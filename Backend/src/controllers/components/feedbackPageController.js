import mongoose from "mongoose";
import Booking from "../../models/Bookings/bookingModel.js";
import Feedback from "../../models/components/feedbackModel.js";
import Trip from "../../models/components/tripModel.js";
import User from "../../models/users/usersModel.js";
import { deleteFeedbackMedia } from "../../services/feedbackMediaService.js";
import { BOOKING_STATUS, PAYMENT_STATUS } from "../../utils/payments/paymentUtils.js";
import statusCode from "../../utils/statusCodes.js";
import { publicTripFilter } from "../../constants/tripConstants.js";

const EVENT_CATEGORIES = new Set([
  "festivals-celebrations",
  "social-gatherings",
  "networking-meetups",
]);

const TARGET_FIELDS =
  "category title destination city description from to banner thumbnail date tripIdentifier";

function apiError(message, status = statusCode.BAD_REQUEST) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function getTargetType(trip) {
  return EVENT_CATEGORIES.has(trip.category) ? "Event" : "Trip";
}

function getTargetName(trip) {
  return trip.title || trip.destination || [trip.from, trip.to].filter(Boolean).join(" to ") || trip.tripIdentifier;
}

function formatTarget(trip) {
  return {
    targetId: String(trip._id),
    targetType: getTargetType(trip),
    name: getTargetName(trip),
    image: trip.banner?.url || trip.thumbnail?.url || "",
  };
}

function formatFeedback(feedback, target) {
  const id = String(feedback._id);
  const targetId = String(feedback.targetId);
  const user = feedback.user && typeof feedback.user === "object" ? feedback.user : null;
  const targetInfo = target
    ? formatTarget(target)
    : { targetId, targetType: feedback.targetType, name: "Trip", image: "" };

  return {
    id,
    _id: id,
    feedbackType: feedback.feedbackType,
    targetType: feedback.targetType,
    targetId: {
      _id: targetInfo.targetId,
      name: targetInfo.name,
      image: targetInfo.image,
    },
    targetName: targetInfo.name,
    targetImage: targetInfo.image,
    user: {
      name: user?.fullName || user?.name || "Traveler",
      image: user?.profileImage || user?.profilePhoto || user?.image || "",
    },
    rating: feedback.rating,
    comment: feedback.comment,
    title: feedback.title,
    media: feedback.media || [],
    isVerified: Boolean(feedback.isVerified),
    moderationStatus: feedback.moderationStatus,
    moderationNote: feedback.moderationNote || "",
    createdAt: feedback.createdAt,
  };
}

async function findTarget(targetType, targetId) {
  if (!["Trip", "Event"].includes(targetType)) {
    throw apiError("Choose a valid trip or event.");
  }
  if (!mongoose.isValidObjectId(targetId)) {
    throw apiError("Choose a valid trip or event.");
  }

  const target = await Trip.findOne({ _id: targetId, ...publicTripFilter })
    .select(TARGET_FIELDS)
    .lean();

  if (!target || getTargetType(target) !== targetType) {
    throw apiError("That trip or event is no longer available.", statusCode.NOT_FOUND);
  }
  return target;
}

function parsePage(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw apiError("Pagination values must be positive whole numbers.");
  }
  return Math.min(parsed, maximum);
}

async function getTargetMap(targetIds, publicOnly = false) {
  const ids = [...new Set(targetIds.map(String))];
  if (ids.length === 0) return new Map();

  const filter = { _id: { $in: ids } };
  if (publicOnly) Object.assign(filter, publicTripFilter);
  const trips = await Trip.find(filter).select(TARGET_FIELDS).lean();
  return new Map(trips.map((trip) => [String(trip._id), trip]));
}

async function hasVerifiedBooking(userId, target) {
  if (!target.date || new Date(target.date).getTime() > Date.now()) return false;
  return Boolean(
    await Booking.exists({
      user: userId,
      trip: target._id,
      status: BOOKING_STATUS.CONFIRMED,
      paymentStatus: PAYMENT_STATUS.PAID,
    })
  );
}

async function cleanupUploadedMedia(media) {
  if (!media || media.length === 0) return;
  try {
    await deleteFeedbackMedia(media);
  } catch (error) {
    console.error("Could not clean up saved feedback media:", error);
  }
}

function normalizeSaveError(error) {
  if (error.code === 11000) {
    error.status = statusCode.CONFLICT;
    error.message = "You have already shared feedback for this trip or event.";
  } else if (error.name === "ValidationError") {
    error.status = statusCode.BAD_REQUEST;
    error.message = Object.values(error.errors)[0]?.message || "Feedback is invalid.";
  }
  return error;
}

export async function getFeedbackTargets(req, res, next) {
  try {
    const trips = await Trip.find(publicTripFilter)
      .select(TARGET_FIELDS)
      .sort({ date: -1, createdAt: -1 })
      .lean();

    return res.status(statusCode.OK).json({
      success: true,
      data: trips.map(formatTarget),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getFeedbackPage(req, res, next) {
  try {
    const page = parsePage(req.query.page, 1);
    const limit = parsePage(req.query.limit, 12, 50);
    const filter = { moderationStatus: "APPROVED" };

    if (req.query.feedbackType !== undefined) {
      if (!["NORMAL", "SPECIAL"].includes(req.query.feedbackType)) {
        throw apiError("Feedback type must be NORMAL or SPECIAL.");
      }
      filter.feedbackType = req.query.feedbackType;
    }

    if (req.query.targetType !== undefined) {
      if (!["Trip", "Event"].includes(req.query.targetType)) {
        throw apiError("Target type must be Trip or Event.");
      }
      filter.targetType = req.query.targetType;
    }

    if (req.query.targetId !== undefined) {
      if (!mongoose.isValidObjectId(req.query.targetId)) {
        throw apiError("Target ID is invalid.");
      }
      filter.targetId = req.query.targetId;
    }

    const [feedback, total] = await Promise.all([
      Feedback.find(filter)
        .populate("user", "fullName profileImage profilePhoto")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Feedback.countDocuments(filter),
    ]);

    const targetMap = await getTargetMap(feedback.map((item) => item.targetId));
    const items = feedback.map((item) =>
      formatFeedback(item, targetMap.get(String(item.targetId)))
    );

    return res.status(statusCode.OK).json({
      success: true,
      data: items,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getFeedbackTrips(req, res, next) {
  try {
    const feedback = await Feedback.find({
      feedbackType: "NORMAL",
      moderationStatus: "APPROVED",
    })
      .populate("user", "fullName profileImage profilePhoto")
      .sort({ createdAt: -1 })
      .lean();

    const targetMap = await getTargetMap(
      feedback.map((item) => item.targetId),
      true
    );
    const groups = new Map();

    for (const item of feedback) {
      const targetId = String(item.targetId);
      const target = targetMap.get(targetId);
      if (!target) continue;

      if (!groups.has(targetId)) {
        const route = [target.from, target.to].filter(Boolean).join(" to ");
        groups.set(targetId, {
          id: targetId,
          destination: target.destination || target.title || target.to || "Trip",
          location: target.city || route,
          subtitle: target.description || route || "Trip experience",
          bannerImage: target.banner?.url || target.thumbnail?.url || "",
          averageRatingTotal: 0,
          averageRating: 0,
          totalReviews: 0,
          reviews: [],
        });
      }

      const group = groups.get(targetId);
      group.averageRatingTotal += Number(item.rating) || 0;
      group.totalReviews += 1;
      group.reviews.push({
        id: String(item._id),
        name: item.user?.fullName || item.user?.name || "Traveler",
        avatar: item.user?.profileImage || item.user?.profilePhoto || item.user?.image || "",
        rating: item.rating,
        text: item.comment || "",
      });
    }

    const data = [...groups.values()].map((group) => {
      const { averageRatingTotal, ...trip } = group;
      return {
        ...trip,
        averageRating: Math.round((averageRatingTotal / group.totalReviews) * 10) / 10,
      };
    });

    return res.status(statusCode.OK).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function createNormalFeedback(req, res, next) {
  try {
    const { targetType, targetId, rating, comment } = req.body ?? {};
    const parsedRating = Number(rating);
    const normalizedComment = typeof comment === "string" ? comment.trim() : "";

    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      throw apiError("Choose a rating from 1 to 5.");
    }
    if (normalizedComment.length < 10 || normalizedComment.length > 2000) {
      throw apiError("Your review must be between 10 and 2000 characters.");
    }

    const userId = req.user?.userId;
    if (!mongoose.isValidObjectId(userId)) {
      throw apiError("Please log in to share feedback.", statusCode.UNAUTHORIZED);
    }

    const [target, user] = await Promise.all([
      findTarget(targetType, targetId),
      User.findById(userId).select("fullName profileImage profilePhoto").lean(),
    ]);
    if (!user) {
      throw apiError("Your account could not be found.", statusCode.UNAUTHORIZED);
    }

    const isVerified = await hasVerifiedBooking(userId, target);
    const feedback = await Feedback.create({
      user: userId,
      targetType,
      targetId,
      feedbackType: "NORMAL",
      rating: parsedRating,
      comment: normalizedComment,
      moderationStatus: "APPROVED",
      moderatedAt: new Date(),
      isVerified,
    });

    return res.status(statusCode.CREATED).json({
      success: true,
      message: "Your review has been shared.",
      data: formatFeedback({ ...feedback.toObject(), user }, target),
    });
  } catch (error) {
    return next(normalizeSaveError(error));
  }
}

export async function createSpecialFeedback(req, res, next) {
  const uploadedMedia = req.feedbackMedia || [];
  let saved = false;

  try {
    const { targetType, targetId, title } = req.body ?? {};
    const normalizedTitle = typeof title === "string" ? title.trim() : "";
    if (normalizedTitle.length > 120) {
      throw apiError("Title can be 120 characters at most.");
    }
    if (uploadedMedia.length === 0) {
      throw apiError("Add at least one image or video.");
    }

    const userId = req.user?.userId;
    if (!mongoose.isValidObjectId(userId)) {
      throw apiError("Please log in to share feedback.", statusCode.UNAUTHORIZED);
    }

    const [target, user] = await Promise.all([
      findTarget(targetType, targetId),
      User.findById(userId).select("fullName profileImage profilePhoto").lean(),
    ]);
    if (!user) {
      throw apiError("Your account could not be found.", statusCode.UNAUTHORIZED);
    }

    const isVerified = await hasVerifiedBooking(userId, target);
    const feedback = await Feedback.create({
      user: userId,
      targetType,
      targetId,
      feedbackType: "SPECIAL",
      title: normalizedTitle || undefined,
      media: uploadedMedia,
      moderationStatus: "PENDING",
      isVerified,
    });
    saved = true;

    return res.status(statusCode.CREATED).json({
      success: true,
      message: "Your photos and videos were submitted for review.",
      data: formatFeedback({ ...feedback.toObject(), user }, target),
    });
  } catch (error) {
    if (!saved) await cleanupUploadedMedia(uploadedMedia);
    return next(normalizeSaveError(error));
  }
}

export async function getFeedbackForModeration(req, res, next) {
  try {
    const page = parsePage(req.query.page, 1);
    const limit = parsePage(req.query.limit, 20, 50);
    const filter = {};

    if (req.query.status && req.query.status !== "ALL") {
      const moderationStatus = String(req.query.status).toUpperCase();
      if (!["PENDING", "APPROVED", "REJECTED"].includes(moderationStatus)) {
        throw apiError("Moderation status is invalid.");
      }
      filter.moderationStatus = moderationStatus;
    }

    if (req.query.feedbackType) {
      if (!["NORMAL", "SPECIAL"].includes(req.query.feedbackType)) {
        throw apiError("Feedback type must be NORMAL or SPECIAL.");
      }
      filter.feedbackType = req.query.feedbackType;
    }

    const [feedback, total] = await Promise.all([
      Feedback.find(filter)
        .populate("user", "fullName profileImage profilePhoto email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Feedback.countDocuments(filter),
    ]);
    const targetMap = await getTargetMap(feedback.map((item) => item.targetId));

    return res.status(statusCode.OK).json({
      success: true,
      data: feedback.map((item) =>
        formatFeedback(item, targetMap.get(String(item.targetId)))
      ),
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function moderateFeedback(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw apiError("Feedback ID is invalid.");
    }

    const moderationStatus = String(req.body?.status || "").toUpperCase();
    if (!["APPROVED", "REJECTED"].includes(moderationStatus)) {
      throw apiError("Status must be APPROVED or REJECTED.");
    }

    const moderationNote =
      typeof req.body?.moderationNote === "string"
        ? req.body.moderationNote.trim()
        : typeof req.body?.rejectionReason === "string"
          ? req.body.rejectionReason.trim()
          : "";
    if (moderationNote.length > 500) {
      throw apiError("Moderation notes can be 500 characters at most.");
    }

    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) {
      throw apiError("Feedback not found.", statusCode.NOT_FOUND);
    }

    feedback.moderationStatus = moderationStatus;
    feedback.moderationNote = moderationNote;
    feedback.moderatedAt = new Date();
    await feedback.save();

    const [target, user] = await Promise.all([
      Trip.findById(feedback.targetId).select(TARGET_FIELDS).lean(),
      User.findById(feedback.user).select("fullName profileImage profilePhoto").lean(),
    ]);

    return res.status(statusCode.OK).json({
      success: true,
      message: `Feedback ${moderationStatus.toLowerCase()}.`,
      data: formatFeedback({ ...feedback.toObject(), user }, target),
    });
  } catch (error) {
    return next(normalizeSaveError(error));
  }
}

import cloudinary from '../../configs/cloudinary.js';
import statusCode from "../../utils/statusCodes.js";
import Trip from "../../models/components/tripModel.js";
import OperatorTrip from "../../models/components/operatorTripModel.js";
import { publicTripFilter } from "../../constants/tripConstants.js";
// Makes a 400 error that your error middleware understands
const badRequest = (message) => {
  const error = new Error(message);
  error.status = statusCode.BAD_REQUEST;
  return error;
};

// "meals" and "roadmap" come as JSON strings in FormData, so turn them back into arrays
const parseJson = (value, name) => {
  try {
    return JSON.parse(value);
  } catch {
    throw badRequest(`${name} is missing or not valid.`);
  }
};

export const createTrip = async (req, res, next) => {
  let images = []; // images already on Cloudinary, so we can delete them if saving fails

  try {
    // 1. Wait for both images to finish uploading
    const results = await Promise.allSettled([req.uploads.banner, req.uploads.thumbnail]);
    const [banner, thumbnail] = results.map((r) => (r.status === "fulfilled" ? r.value : undefined));
    images = [banner, thumbnail].filter(Boolean);

    // 2. Check the images
    if (req.uploadError) throw badRequest(req.uploadError);
    if (results.some((r) => r.status === "rejected")) {
      throw new Error("Image upload failed. Please try again.");
    }
    if (!banner || !thumbnail) {
      throw badRequest("Banner image and small image are both required.");
    }

    // 3. Take only the fields we expect (so nobody can send isActive, tripIdentifier, etc.)
    const {
      from, to, guide, date,
      pickupTime, pickupLocation, dropTime, dropLocation,
      duration, pricePerHead,
      tripType, stays, travel, termsType, customTerms,
    } = req.body;

    // 4. Save the trip (the model creates the tripIdentifier and checks everything)
    const trip = await Trip.create({
      from, to, guide, date,
      pickupTime, pickupLocation, dropTime, dropLocation,
      duration, pricePerHead,
      tripType, stays, travel, termsType, customTerms,
      meals: req.body.meals ? parseJson(req.body.meals, "meals") : [],
      roadmap: parseJson(req.body.roadmap, "roadmap"),
      banner,
      thumbnail,
    });



    return res.status(201).json({
      success: true,
      message: "Trip added successfully.",
      data: trip,
    });
  } catch (err) {
    // Saving failed, so remove the images we already uploaded
    await Promise.all(images.map((img) => cloudinary.uploader.destroy(img.publicId))).catch(() => {});

    // Turn common database errors into clear 400 messages
    if (err.name === "ValidationError") {
      err.status = statusCode.BAD_REQUEST;
      err.message = Object.values(err.errors)[0].message;
    }
    if (err.code === 11000) {
      err.status = statusCode.BAD_REQUEST;
      err.message = "Trip identifier already exists. Please try again.";
    }

    return next(err);
  }
};

export const getAllTripsForAdmin = async (req, res, next) => {
  try {
    // Exclude deleted trips by default in admin listing
    const trips = await Trip.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 });

    return res.status(statusCode.OK).json({
      success: true,
      data: trips,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateTripVisibility = async (req, res, next) => {
  try {
    const { isActive } = req.body ?? {};

    if (typeof isActive !== "boolean") {
      throw badRequest("isActive must be a boolean.");
    }

    const trip = await Trip.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive } },
      { new: true, runValidators: true }
    );

    if (!trip) {
      const error = new Error("Trip not found.");
      error.status = statusCode.NOT_FOUND;
      return next(error);
    }

    return res.status(statusCode.OK).json({
      success: true,
      message: isActive ? "Trip is live again." : "Trip hidden successfully.",
      data: trip,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * Checks if a trip document is publicly visible.
 * Tolerant of old documents: missing status/isActive defaults to visible.
 * @param {Object} trip - Trip document
 * @returns {boolean}
 */
const isTripPubliclyVisible = (trip) => {
  if (!trip) return false;
  // status: missing or "approved" or "pending" -> visible; "rejected" -> hidden
  const status = trip.status ?? "approved";
  if (status === "rejected") return false;
  // isActive: missing or true -> visible; false -> hidden
  const isActive = trip.isActive ?? true;
  if (isActive === false) return false;
  // isDeleted: missing or false -> visible; true -> hidden
  const isDeleted = trip.isDeleted ?? false;
  if (isDeleted === true) return false;
  return true;
};

export const getTripById = async (req, res, next) => {
  try {
    let trip = await Trip.findById(req.params.id).populate(
      "operator",
      "name location experience profileImage"
    );

    // Fall back to operator-created custom packages (OperatorTrip collection)
    if (!trip) {
      const operatorTrip = await OperatorTrip.findById(req.params.id).populate(
        "operator",
        "name location experience profileImage"
      );
      if (
        !operatorTrip ||
        operatorTrip.status !== "approved" ||
        operatorTrip.isActive === false ||
        operatorTrip.isDeleted === true
      ) {
        const error = new Error("Trip not found.");
        error.status = statusCode.NOT_FOUND;
        return next(error);
      }
      trip = operatorTrip;
    }

    // Public API: only show active, approved trips (tolerant of old documents)
    if (!trip || !isTripPubliclyVisible(trip)) {
      const error = new Error("Trip not found.");
      error.status = statusCode.NOT_FOUND;
      return next(error);
    }

    return res.status(200).json({ success: true, data: trip });
  } catch (err) {
    return next(err);
  }
};

export const deleteTripById = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      const error = new Error("Trip not found.");
      error.status = statusCode.NOT_FOUND;
      return next(error);
    }

    // Soft delete: mark as deleted instead of permanently removing
    trip.isDeleted = true;
    await trip.save();

    res.status(200).json({
      success: true,
      message: "Trip deleted successfully.",
    });
  } catch (err) {
    return next(err);
  }
};
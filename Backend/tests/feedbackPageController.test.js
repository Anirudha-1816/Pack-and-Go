import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { Readable, Writable } from "node:stream";
import cloudinary from "../src/configs/cloudinary.js";
import { uploadFeedbackFiles } from "../src/middlewares/Uploads/feedbackUploadMiddleware.js";
import Booking from "../src/models/Bookings/bookingModel.js";
import Feedback from "../src/models/components/feedbackModel.js";
import Trip from "../src/models/components/tripModel.js";
import User from "../src/models/users/usersModel.js";
import { uploadFeedbackMedia } from "../src/services/feedbackMediaService.js";
import {
  createNormalFeedback,
  createSpecialFeedback,
  getFeedbackForModeration,
  getFeedbackPage,
  getFeedbackTargets,
  getFeedbackTrips,
  moderateFeedback,
} from "../src/controllers/components/feedbackPageController.js";

const userId = new mongoose.Types.ObjectId().toString();
const targetId = new mongoose.Types.ObjectId().toString();
const feedbackId = new mongoose.Types.ObjectId().toString();
const target = {
  _id: new mongoose.Types.ObjectId(targetId),
  category: "curated-trips",
  title: "Coastal escape",
  from: "Goa",
  to: "Gokarna",
  date: new Date("2025-01-01"),
  banner: { url: "https://example.test/coast.jpg" },
};
const user = { _id: userId, fullName: "Test Traveler" };

function response() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

async function withStubs(stubs, callback) {
  const originals = stubs.map(([model, method]) => [model, method, model[method]]);
  try {
    for (const [model, method, implementation] of stubs) model[method] = implementation;
    await callback();
  } finally {
    for (const [model, method, original] of originals) model[method] = original;
  }
}

function targetQuery() {
  return {
    select() {
      return this;
    },
    lean: async () => target,
  };
}

function userQuery() {
  return {
    select() {
      return this;
    },
    lean: async () => user,
  };
}

test("feedback targets distinguish event categories and expose a usable image/name", async () => {
  const event = { ...target, category: "festivals-celebrations" };
  await withStubs(
    [[Trip, "find", () => ({
      select() { return this; },
      sort() { return this; },
      lean: async () => [event],
    })]],
    async () => {
      const res = response();
      await getFeedbackTargets({}, res, (error) => { throw error; });

      assert.equal(res.statusCode, 200);
      assert.deepEqual(res.body.data[0], {
        targetId: String(event._id),
        targetType: "Event",
        name: event.title,
        image: event.banner.url,
      });
    }
  );
});

test("public feedback lists only approved entries and reports pagination", async () => {
  const approved = {
    _id: feedbackId,
    user: { fullName: user.fullName },
    targetType: "Trip",
    targetId: target._id,
    feedbackType: "NORMAL",
    rating: 5,
    comment: "An excellent trip with a great guide.",
    media: [],
    moderationStatus: "APPROVED",
    createdAt: new Date("2026-01-01"),
  };
  let listFilter;

  await withStubs(
    [
      [Feedback, "find", (filter) => {
        listFilter = filter;
        return {
          populate() { return this; },
          sort() { return this; },
          skip() { return this; },
          limit() { return this; },
          lean: async () => [approved],
        };
      }],
      [Feedback, "countDocuments", async () => 1],
      [Trip, "find", () => ({
        select() { return this; },
        lean: async () => [target],
      })],
    ],
    async () => {
      const res = response();
      await getFeedbackPage(
        { query: { feedbackType: "NORMAL", page: "1", limit: "12" } },
        res,
        (error) => { throw error; }
      );

      assert.deepEqual(listFilter, { moderationStatus: "APPROVED", feedbackType: "NORMAL" });
      assert.equal(res.body.data[0].targetId.name, target.title);
      assert.equal(res.body.data[0].user.name, user.fullName);
      assert.equal(res.body.totalPages, 1);
    }
  );
});

test("landing feedback groups approved reviews and maps trip fields to slider data", async () => {
  const landingTarget = {
    ...target,
    destination: "Gokarna",
    city: "Karnataka",
    description: "A relaxed coastal escape",
  };
  const reviews = [
    {
      _id: new mongoose.Types.ObjectId(),
      user: { fullName: "Recent Traveler", profileImage: "/recent.jpg" },
      targetId: landingTarget._id,
      rating: 5,
      comment: "The beach stay was excellent.",
      createdAt: new Date("2026-02-02"),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      user: { fullName: "Earlier Traveler" },
      targetId: landingTarget._id,
      rating: 4,
      comment: "A lovely trip.",
      createdAt: new Date("2026-02-01"),
    },
  ];
  let feedbackFilter;
  let targetFilter;

  await withStubs(
    [
      [Feedback, "find", (filter) => {
        feedbackFilter = filter;
        return {
          populate() { return this; },
          sort() { return this; },
          lean: async () => reviews,
        };
      }],
      [Trip, "find", (filter) => {
        targetFilter = filter;
        return {
          select() { return this; },
          lean: async () => [landingTarget],
        };
      }],
    ],
    async () => {
      const res = response();
      await getFeedbackTrips({}, res, (error) => { throw error; });

      assert.deepEqual(feedbackFilter, {
        feedbackType: "NORMAL",
        moderationStatus: "APPROVED",
      });
      assert.deepEqual(targetFilter.status, { $ne: "rejected" });
      assert.deepEqual(targetFilter.isActive, { $ne: false });
      assert.deepEqual(targetFilter.isDeleted, { $ne: true });
      assert.deepEqual(res.body.data[0], {
        id: String(landingTarget._id),
        destination: "Gokarna",
        location: "Karnataka",
        subtitle: "A relaxed coastal escape",
        bannerImage: landingTarget.banner.url,
        averageRating: 4.5,
        totalReviews: 2,
        reviews: [
          {
            id: String(reviews[0]._id),
            name: "Recent Traveler",
            avatar: "/recent.jpg",
            rating: 5,
            text: "The beach stay was excellent.",
          },
          {
            id: String(reviews[1]._id),
            name: "Earlier Traveler",
            avatar: "",
            rating: 4,
            text: "A lovely trip.",
          },
        ],
      });
    }
  );
});

test("normal feedback is published immediately and booking verification is server-derived", async () => {
  let savedFeedback;
  await withStubs(
    [
      [Trip, "findOne", targetQuery],
      [User, "findById", userQuery],
      [Booking, "exists", async () => ({ _id: "paid-booking" })],
      [Feedback, "create", async (document) => {
        savedFeedback = document;
        return {
          ...document,
          _id: feedbackId,
          toObject: () => ({ ...document, _id: feedbackId }),
        };
      }],
    ],
    async () => {
      const res = response();
      await createNormalFeedback(
        {
          user: { userId },
          body: {
            targetType: "Trip",
            targetId,
            rating: 5,
            comment: "An excellent trip with a great guide.",
          },
        },
        res,
        (error) => { throw error; }
      );

      assert.equal(res.statusCode, 201);
      assert.equal(savedFeedback.moderationStatus, "APPROVED");
      assert.equal(savedFeedback.isVerified, true);
      assert.equal(res.body.data.user.name, user.fullName);
    }
  );
});

test("special feedback stays pending after media upload", async () => {
  const uploadedMedia = [{
    mediaType: "image",
    url: "https://example.test/upload.jpg",
    publicId: "feedback/upload",
    mimeType: "image/jpeg",
    size: 512,
    order: 0,
  }];
  let savedFeedback;

  await withStubs(
    [
      [Trip, "findOne", targetQuery],
      [User, "findById", userQuery],
      [Booking, "exists", async () => null],
      [Feedback, "create", async (document) => {
        savedFeedback = document;
        return {
          ...document,
          _id: feedbackId,
          toObject: () => ({ ...document, _id: feedbackId }),
        };
      }],
    ],
    async () => {
      const res = response();
      await createSpecialFeedback(
        {
          user: { userId },
          body: { targetType: "Trip", targetId, title: "A great day" },
          feedbackMedia: uploadedMedia,
        },
        res,
        (error) => { throw error; }
      );

      assert.equal(res.statusCode, 201);
      assert.equal(savedFeedback.feedbackType, "SPECIAL");
      assert.equal(savedFeedback.moderationStatus, "PENDING");
      assert.equal(savedFeedback.isVerified, false);
      assert.deepEqual(savedFeedback.media, uploadedMedia);
    }
  );
});

test("admin moderation updates the model status and returns the resolved target", async () => {
  const feedback = {
    _id: feedbackId,
    user: userId,
    targetType: "Trip",
    targetId: target._id,
    feedbackType: "SPECIAL",
    title: "A great day",
    media: [],
    moderationStatus: "PENDING",
    toObject() {
      return {
        _id: this._id,
        user: this.user,
        targetType: this.targetType,
        targetId: this.targetId,
        feedbackType: this.feedbackType,
        title: this.title,
        media: this.media,
        moderationStatus: this.moderationStatus,
      };
    },
    async save() {},
  };

  await withStubs(
    [
      [Feedback, "findById", async () => feedback],
      [Trip, "findById", () => ({
        select() { return this; },
        lean: async () => target,
      })],
      [User, "findById", userQuery],
    ],
    async () => {
      const res = response();
      await moderateFeedback(
        { params: { id: feedbackId }, body: { status: "APPROVED" } },
        res,
        (error) => { throw error; }
      );

      assert.equal(feedback.moderationStatus, "APPROVED");
      assert.ok(feedback.moderatedAt instanceof Date);
      assert.equal(res.body.data.targetName, target.title);
    }
  );
});

test("feedback media uploads stream to Cloudinary and enforce the image size limit", async () => {
  const originalUploadStream = cloudinary.uploader.upload_stream;
  cloudinary.uploader.upload_stream = (options, callback) =>
    new Writable({
      write(chunk, encoding, done) {
        done();
      },
      final(done) {
        callback(null, {
          secure_url: "https://example.test/feedback.jpg",
          public_id: "feedback/test",
          resource_type: options.resource_type,
        });
        done();
      },
    });

  try {
    const uploaded = await uploadFeedbackMedia(
      Readable.from([Buffer.from("image-data")]),
      { mimeType: "image/jpeg", order: 0 }
    );
    assert.equal(uploaded.publicId, "feedback/test");
    assert.equal(uploaded.mediaType, "image");
    assert.equal(uploaded.size, 10);

    const boundary = "feedback-test-boundary";
    const multipartBody = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="targetType"',
      "",
      "Trip",
      `--${boundary}`,
      'Content-Disposition: form-data; name="targetId"',
      "",
      targetId,
      `--${boundary}`,
      'Content-Disposition: form-data; name="media"; filename="trip.jpg"',
      "Content-Type: image/jpeg",
      "",
      "image-data",
      `--${boundary}--`,
      "",
    ].join("\r\n");
    const req = Readable.from([Buffer.from(multipartBody)]);
    req.headers = { "content-type": `multipart/form-data; boundary=${boundary}` };
    await new Promise((resolve, reject) => {
      uploadFeedbackFiles(req, {}, (error) => error ? reject(error) : resolve());
    });
    assert.equal(req.body.targetType, "Trip");
    assert.equal(req.feedbackMedia[0].mimeType, "image/jpeg");

    await assert.rejects(
      uploadFeedbackMedia(
        Readable.from([Buffer.alloc(10 * 1024 * 1024 + 1)]),
        { mimeType: "image/jpeg", order: 0 }
      ),
      /Images must be 10 MB or smaller/
    );
  } finally {
    cloudinary.uploader.upload_stream = originalUploadStream;
  }
});

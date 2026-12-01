import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import OperatorTrip from "../src/models/components/operatorTripModel.js";
import Operator from "../src/models/users/operatorsModel.js";
import Trip from "../src/models/components/tripModel.js";
import { createOperatorTrip } from "../src/controllers/operators/operatorTripController.js";
import { approveOperatorTrip } from "../src/services/operatorTripService.js";

test("copies category and category details when approving an operator trip", async () => {
  const operatorTripId = new mongoose.Types.ObjectId().toString();
  const categoryDetails = { eventType: "Workshop", ageGroup: "18+" };
  const operatorTrip = {
    status: "pending",
    operator: operatorTripId,
    category: "social-gatherings",
    categoryDetails,
    title: "Community workshop",
    description: "A social workshop for travelers.",
    destination: "Jaipur",
    from: "Jaipur",
    to: "Jaipur",
    date: new Date("2026-12-10"),
    save: async () => {},
  };
  const session = {
    startTransaction() {},
    commitTransaction: async () => {},
    abortTransaction: async () => {},
    endSession() {},
  };

  const originals = {
    startSession: mongoose.startSession,
    findOperatorTrip: OperatorTrip.findById,
    findOperator: Operator.findById,
    createTrip: Trip.create,
  };
  let createdTrip;

  try {
    mongoose.startSession = async () => session;
    OperatorTrip.findById = () => ({ session: async () => operatorTrip });
    Operator.findById = () => ({ session: async () => ({ location: "Jaipur" }) });
    Trip.create = async ([tripData]) => {
      createdTrip = tripData;
      return [{ _id: new mongoose.Types.ObjectId() }];
    };

    await approveOperatorTrip(operatorTripId);

    assert.equal(createdTrip.category, "social-gatherings");
    assert.deepEqual(createdTrip.categoryDetails, categoryDetails);
    assert.equal(createdTrip.title, operatorTrip.title);
    assert.equal(createdTrip.description, operatorTrip.description);
    assert.equal(createdTrip.destination, operatorTrip.destination);
  } finally {
    mongoose.startSession = originals.startSession;
    OperatorTrip.findById = originals.findOperatorTrip;
    Operator.findById = originals.findOperator;
    Trip.create = originals.createTrip;
  }
});

test("event trip models do not require curated-trip-only fields", async () => {
  const operatorId = new mongoose.Types.ObjectId();
  const image = { url: "https://example.test/event.jpg", publicId: "event-image" };
  const operatorTrip = new OperatorTrip({
    tripIdentifier: "PG-JAI-JAI-20261210-1234",
    operator: operatorId,
    category: "festivals-celebrations",
    title: "Festival",
    description: "A city festival.",
    destination: "Jaipur",
    from: "Jaipur",
    to: "Jaipur",
    guide: "Host",
    date: new Date("2026-12-10"),
    pickupDropType: "self",
    meetupPoint: "Main entrance",
    duration: 1,
    maxTravelers: 20,
    pricePerHead: 500,
    banner: image,
    thumbnail: image,
  });
  const publicTrip = new Trip({
    tripIdentifier: "PG-JAI-JAI-20261210-5678",
    category: "festivals-celebrations",
    title: "Festival",
    description: "A city festival.",
    destination: "Jaipur",
    from: "Jaipur",
    to: "Jaipur",
    guide: "Host",
    date: new Date("2026-12-10"),
    pickupDropType: "self",
    meetupPoint: "Main entrance",
    duration: 1,
    maxTravelers: 20,
    pricePerHead: 500,
    banner: image,
    thumbnail: image,
  });

  await assert.doesNotReject(operatorTrip.validate());
  await assert.doesNotReject(publicTrip.validate());

  const curatedTrip = new OperatorTrip({
    ...operatorTrip.toObject(),
    category: "curated-trips",
    tripType: undefined,
    stays: undefined,
    travel: undefined,
    roadmap: [{ place: "Jaipur", days: 1 }],
  });
  const curatedValidationError = await curatedTrip.validate().then(
    () => null,
    (error) => error
  );
  assert.ok(curatedValidationError.errors.tripType);
  assert.ok(curatedValidationError.errors.stays);
  assert.ok(curatedValidationError.errors.travel);
});

test("event submissions accept availableSeats and keep their schedule details", async () => {
  const image = { url: "https://example.test/event.jpg", publicId: "event-image" };
  const detailsByCategory = [
    {
      category: "festivals-celebrations",
      details: {
        eventType: "Music Festival",
        dressCode: "Casual Wear",
        startTime: "18:00",
        endTime: "22:00",
      },
    },
    {
      category: "adventure-outdoors",
      details: {
        activityType: "Trekking",
        duration: "3",
        durationUnit: "hours",
        difficultyLevel: "Easy",
        safetyInstructions: "Follow the guide.",
        guideIncluded: "Yes",
        startTime: "07:00",
        endTime: "10:00",
      },
    },
    {
      category: "social-gatherings",
      details: {
        eventType: "Cafe Meetup",
        ageGroup: "all",
        atmosphere: "casual",
        dressCode: "Casual Wear",
        foodAndDrinks: "snacks",
        startTime: "18:00",
        endTime: "20:00",
      },
    },
  ];
  const originals = {
    findOperator: Operator.findById,
    createTrip: OperatorTrip.create,
  };
  const savedTrips = [];

  try {
    Operator.findById = async () => ({ name: "Operator" });
    OperatorTrip.create = async (tripData) => {
      savedTrips.push(tripData);
      return tripData;
    };

    for (const { category, details } of detailsByCategory) {
      const req = {
        user: { userId: new mongoose.Types.ObjectId().toString() },
        uploads: {
          banner: Promise.resolve(image),
          thumbnail: Promise.resolve(image),
        },
        body: {
          title: "Test event",
          description: "An operator-hosted event.",
          destination: "Jaipur",
          date: "2026-12-10",
          pickupDropType: "self",
          meetupPoint: "Main entrance",
          availableSeats: "12",
          pricePerHead: "500",
          termsType: "regular",
          category,
          categoryDetails: JSON.stringify(details),
        },
      };
      const res = {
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
      let requestError;

      await createOperatorTrip(req, res, (error) => {
        requestError = error;
      });

      assert.equal(requestError, undefined);
      assert.equal(res.statusCode, 201);
    }

    assert.equal(savedTrips.length, detailsByCategory.length);
    for (const trip of savedTrips) {
      assert.equal(trip.duration, 1);
      assert.equal(trip.maxTravelers, 12);
      assert.ok(trip.categoryDetails.startTime);
      assert.ok(trip.categoryDetails.endTime);
      assert.equal(trip.tripType, undefined);
      assert.equal(trip.stays, undefined);
      assert.equal(trip.travel, undefined);
    }
  } finally {
    Operator.findById = originals.findOperator;
    OperatorTrip.create = originals.createTrip;
  }
});

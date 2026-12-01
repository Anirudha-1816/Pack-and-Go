import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import OperatorTrip from "../src/models/components/operatorTripModel.js";
import Operator from "../src/models/users/operatorsModel.js";
import Trip from "../src/models/components/tripModel.js";
import { approveOperatorTrip } from "../src/services/operatorTripService.js";

test("copies category and category details when approving an operator trip", async () => {
  const operatorTripId = new mongoose.Types.ObjectId().toString();
  const categoryDetails = { eventType: "Workshop", ageGroup: "18+" };
  const operatorTrip = {
    status: "pending",
    operator: operatorTripId,
    category: "social-gatherings",
    categoryDetails,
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
  } finally {
    mongoose.startSession = originals.startSession;
    OperatorTrip.findById = originals.findOperatorTrip;
    Operator.findById = originals.findOperator;
    Trip.create = originals.createTrip;
  }
});

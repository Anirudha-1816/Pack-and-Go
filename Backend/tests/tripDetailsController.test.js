import test from "node:test";
import assert from "node:assert/strict";
import Trip from "../src/models/components/tripModel.js";
import OperatorTrip from "../src/models/components/operatorTripModel.js";
import { getTripById } from "../src/controllers/Trips/tripController.js";

test("public trip details populate only public operator profile fields", async () => {
  const originalTripFindById = Trip.findById;
  const originalOperatorTripFindById = OperatorTrip.findById;
  const trip = {
    _id: "public-trip-id",
    status: "approved",
    isActive: true,
    isDeleted: false,
    operator: {
      name: "Pack & Go Host",
      location: "Jaipur",
      experience: 4,
      profileImage: "https://example.com/host.jpg",
    },
  };
  let populateArgs;
  let responseStatus;
  let responseBody;

  try {
    Trip.findById = () => ({
      populate: (...args) => {
        populateArgs = args;
        return Promise.resolve(trip);
      },
    });
    OperatorTrip.findById = () => {
      throw new Error("OperatorTrip fallback should not run when a public Trip exists");
    };

    await getTripById(
      { params: { id: "public-trip-id" } },
      {
        status(code) {
          responseStatus = code;
          return this;
        },
        json(body) {
          responseBody = body;
          return this;
        },
      },
      (error) => {
        throw error;
      }
    );

    assert.deepEqual(populateArgs, ["operator", "name location experience profileImage"]);
    assert.equal(responseStatus, 200);
    assert.equal(responseBody.data.operator.name, "Pack & Go Host");
    assert.equal(responseBody.data.operator.location, "Jaipur");
  } finally {
    Trip.findById = originalTripFindById;
    OperatorTrip.findById = originalOperatorTripFindById;
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import Session from "../src/models/sessions/sessionModel.js";
import checkForAuth from "../src/middlewares/Authentication/checkForAuth.js";
import { revokeAuthSession } from "../src/utils/sessions/authSession.js";

test("requires a non-revoked database session matching the JWT", async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindOne = Session.findOne;
  process.env.JWT_SECRET = "test-jwt-secret";

  try {
    let query;
    Session.findOne = (filter) => {
      query = filter;
      return { select: async () => ({ _id: "session-record" }) };
    };

    const req = {
      cookies: {
        token: jwt.sign(
          {
            userId: "507f1f77bcf86cd799439011",
            role: "user",
            sessionId: "test-session",
          },
          process.env.JWT_SECRET
        ),
      },
    };
    let middlewareError;
    await checkForAuth(req, {}, (error) => {
      middlewareError = error;
    });

    assert.equal(middlewareError, undefined);
    assert.equal(req.user.role, "user");
    assert.equal(query.sessionId, "test-session");
    assert.equal(query.isRevoked, false);
    assert.ok(query.expiresAt.$gt instanceof Date);

    Session.findOne = () => ({ select: async () => null });
    let rejectedError;
    await checkForAuth(req, {}, (error) => {
      rejectedError = error;
    });
    assert.equal(rejectedError.status, 401);
  } finally {
    Session.findOne = originalFindOne;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test("rejects authentication tokens without a session identifier", async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindOne = Session.findOne;
  process.env.JWT_SECRET = "test-jwt-secret";
  Session.findOne = () => {
    throw new Error("Session lookup should not run");
  };

  try {
    const req = {
      cookies: {
        token: jwt.sign(
          { userId: "507f1f77bcf86cd799439011", role: "admin" },
          process.env.JWT_SECRET
        ),
      },
    };
    let middlewareError;
    await checkForAuth(req, {}, (error) => {
      middlewareError = error;
    });

    assert.equal(middlewareError.status, 401);
  } finally {
    Session.findOne = originalFindOne;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test("revokes only the matching authenticated session", async () => {
  const originalUpdateOne = Session.updateOne;
  let update;
  Session.updateOne = async (filter, changes) => {
    update = { filter, changes };
  };

  try {
    await revokeAuthSession({
      userId: "507f1f77bcf86cd799439011",
      role: "user",
      sessionId: "logout-session",
    });

    assert.equal(update.filter.sessionId, "logout-session");
    assert.equal(update.filter.isRevoked, false);
    assert.equal(update.changes.$set.isRevoked, true);
    assert.ok(update.filter.$or.some((condition) => condition.role === "user"));
  } finally {
    Session.updateOne = originalUpdateOne;
  }
});

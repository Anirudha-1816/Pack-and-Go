import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import Session from "../src/models/sessions/sessionModel.js";
import checkForAuth from "../src/middlewares/Authentication/checkForAuth.js";
import { getAuthSessions } from "../src/controllers/users/userController.js";
import {
  createAuthSession,
  getActiveAuthSessions,
  revokeAuthSession,
  revokeOtherAuthSession,
} from "../src/utils/sessions/authSession.js";

test("creates a user-owned session with parsed request details and expiry", async () => {
  const originalCreate = Session.create;
  const expiresAt = new Date(Date.now() + 60_000);
  let document;
  Session.create = async (session) => {
    document = session;
  };

  try {
    const sessionId = await createAuthSession(
      {
        headers: {
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
        },
        ip: "192.0.2.1",
      },
      "507f1f77bcf86cd799439011",
      "user",
      expiresAt
    );

    assert.match(sessionId, /^[0-9a-f-]{36}$/i);
    assert.equal(document.user, "507f1f77bcf86cd799439011");
    assert.equal(document.role, "user");
    assert.equal(document.sessionId, sessionId);
    assert.equal(document.deviceType, "desktop");
    assert.match(document.operatingSystem, /Windows/);
    assert.match(document.browser, /Chrome/);
    assert.equal(document.ipAddress, "192.0.2.1");
    assert.equal(document.expiresAt, expiresAt);
  } finally {
    Session.create = originalCreate;
  }
});

test("requires a non-revoked database session matching the JWT", async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindOneAndUpdate = Session.findOneAndUpdate;
  process.env.JWT_SECRET = "test-jwt-secret";

  try {
    let query;
    Session.findOneAndUpdate = (filter, update) => {
      query = filter;
      assert.ok(update.$set.lastActive instanceof Date);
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

    Session.findOneAndUpdate = () => ({ select: async () => null });
    let rejectedError;
    await checkForAuth(req, {}, (error) => {
      rejectedError = error;
    });
    assert.equal(rejectedError.status, 401);
  } finally {
    Session.findOneAndUpdate = originalFindOneAndUpdate;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test("lists only active sessions for the authenticated principal", async () => {
  const originalFind = Session.find;
  let query;
  let selectedFields;

  Session.find = (filter) => {
    query = filter;
    return {
      select(fields) {
        selectedFields = fields;
        return this;
      },
      sort() {
        return this;
      },
      lean: async () => [],
    };
  };

  try {
    const sessions = await getActiveAuthSessions({
      userId: "507f1f77bcf86cd799439011",
      role: "user",
      sessionId: "current-session",
    });

    assert.deepEqual(sessions, []);
    assert.equal(query.user, "507f1f77bcf86cd799439011");
    assert.equal(query.isRevoked, false);
    assert.ok(query.expiresAt.$gt instanceof Date);
    assert.ok(query.$or.some((condition) => condition.role === "user"));
    assert.match(selectedFields, /sessionId/);
  } finally {
    Session.find = originalFind;
  }
});

test("session responses identify the current device without exposing session IDs", async () => {
  const originalFind = Session.find;
  Session.find = () => ({
    select() {
      return this;
    },
    sort() {
      return this;
    },
    lean: async () => [
      {
        _id: "507f1f77bcf86cd799439012",
        sessionId: "jwt-session-id",
        deviceType: "desktop",
        browser: "Chrome",
      },
    ],
  });

  const response = {};
  const res = {
    status(code) {
      response.status = code;
      return this;
    },
    json(body) {
      response.body = body;
      return this;
    },
  };

  try {
    await getAuthSessions(
      {
        user: {
          userId: "507f1f77bcf86cd799439011",
          role: "user",
          sessionId: "jwt-session-id",
        },
      },
      res,
      (error) => {
        throw error;
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.data[0].id, "507f1f77bcf86cd799439012");
    assert.equal(response.body.data[0].isCurrent, true);
    assert.equal("sessionId" in response.body.data[0], false);
  } finally {
    Session.find = originalFind;
  }
});

test("revokes only an active other session belonging to the principal", async () => {
  const originalUpdateOne = Session.updateOne;
  let query;
  let changes;
  Session.updateOne = async (filter, update) => {
    query = filter;
    changes = update;
    return { modifiedCount: 1 };
  };

  try {
    const revoked = await revokeOtherAuthSession({
      userId: "507f1f77bcf86cd799439011",
      role: "user",
      sessionId: "current-session",
    }, "507f1f77bcf86cd799439012");

    assert.equal(revoked, true);
    assert.equal(query._id, "507f1f77bcf86cd799439012");
    assert.equal(query.user, "507f1f77bcf86cd799439011");
    assert.equal(query.sessionId.$ne, "current-session");
    assert.equal(query.isRevoked, false);
    assert.ok(query.expiresAt.$gt instanceof Date);
    assert.equal(changes.$set.isRevoked, true);
  } finally {
    Session.updateOne = originalUpdateOne;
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

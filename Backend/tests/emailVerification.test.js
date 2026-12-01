import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { requireVerifiedEmail } from "../src/middlewares/verifications/requireVerifiedEmail.js";

const secretName = "EMAIL_VERIFICATION_SECRET";

const verifyRequest = async (email, token) => {
  const req = {
    headers: { authorization: `Bearer ${token}` },
    body: { email },
  };
  let middlewareError;

  await new Promise((resolve) => {
    requireVerifiedEmail(req, {}, (error) => {
      middlewareError = error;
      resolve();
    });
  });

  return { req, error: middlewareError };
};

test("accepts a valid verification token for the submitted email", async () => {
  const previousSecret = process.env[secretName];
  process.env[secretName] = "test-email-verification-secret";

  try {
    const token = jwt.sign(
      { email: "traveler@example.org", purpose: "email_verification" },
      process.env[secretName],
      { expiresIn: "10m" }
    );

    const { req, error } = await verifyRequest("traveler@example.org", token);
    assert.equal(error, undefined);
    assert.equal(req.verifiedEmail, "traveler@example.org");
  } finally {
    if (previousSecret === undefined) delete process.env[secretName];
    else process.env[secretName] = previousSecret;
  }
});

test("rejects a verification token for a different email", async () => {
  const previousSecret = process.env[secretName];
  process.env[secretName] = "test-email-verification-secret";

  try {
    const token = jwt.sign(
      { email: "verified@example.org", purpose: "email_verification" },
      process.env[secretName],
      { expiresIn: "10m" }
    );

    const { error } = await verifyRequest("other@example.org", token);
    assert.equal(error.status, 403);
  } finally {
    if (previousSecret === undefined) delete process.env[secretName];
    else process.env[secretName] = previousSecret;
  }
});

test("rejects missing and malformed verification tokens", async () => {
  const missing = await verifyRequest("traveler@example.org", "");
  const malformed = await verifyRequest("traveler@example.org", "not-a-token");

  assert.equal(missing.error.status, 403);
  assert.equal(malformed.error.status, 403);
});

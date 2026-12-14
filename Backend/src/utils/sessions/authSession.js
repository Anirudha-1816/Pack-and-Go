import { randomUUID } from "node:crypto";
import Session from "../../models/sessions/sessionModel.js";
import { getRequestInfo } from "../device/getRequestInfo.js";

const roleFilter = (role) => role === "user"
  ? { $or: [{ role: "user" }, { role: { $exists: false } }] }
  : { role };

export const createAuthSession = async (req, principalId, role, expiresAt) => {
  const sessionId = randomUUID();

  await Session.create({
    user: principalId,
    role,
    sessionId,
    ...getRequestInfo(req),
    expiresAt,
  });

  return sessionId;
};

export const revokeAuthSession = async (principal) => {
  if (!principal?.sessionId || !principal?.userId) return;

  await Session.updateOne(
    {
      user: principal.userId,
      ...roleFilter(principal.role || "user"),
      sessionId: principal.sessionId,
      isRevoked: false,
    },
    { $set: { isRevoked: true } }
  );
};

export const getActiveAuthSessions = async (principal) => {
  if (!principal?.sessionId || !principal?.userId) return [];

  return Session.find({
    user: principal.userId,
    ...roleFilter(principal.role || "user"),
    isRevoked: false,
    expiresAt: { $gt: new Date() },
  })
    .select(
      "_id sessionId deviceType operatingSystem browser ipAddress location lastActive expiresAt createdAt"
    )
    .sort({ lastActive: -1 })
    .lean();
};

export const revokeOtherAuthSession = async (principal, sessionRecordId) => {
  if (!principal?.sessionId || !principal?.userId) return false;

  const result = await Session.updateOne(
    {
      _id: sessionRecordId,
      user: principal.userId,
      ...roleFilter(principal.role || "user"),
      sessionId: { $ne: principal.sessionId },
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    },
    { $set: { isRevoked: true } }
  );

  return result.modifiedCount === 1;
};

export const revokeOtherAuthSessions = async (principal) => {
  if (!principal?.sessionId || !principal?.userId) return;

  await Session.updateMany(
    {
      user: principal.userId,
      ...roleFilter(principal.role || "user"),
      sessionId: { $ne: principal.sessionId },
      isRevoked: false,
    },
    { $set: { isRevoked: true } }
  );
};

export const revokePrincipalSessions = async (principalId, role) => {
  await Session.updateMany(
    { user: principalId, role, isRevoked: false },
    { $set: { isRevoked: true } }
  );
};

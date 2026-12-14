import jwt from 'jsonwebtoken'
import statusCode from '../../utils/statusCodes.js';
import Session from '../../models/sessions/sessionModel.js';

const unauthorized = (message = "Please login first.") => {
  const error = new Error(message);
  error.status = statusCode.UNAUTHORIZED;
  error.extraDetails = "Please Login First";
  return error;
};

const checkForAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token) return next(unauthorized("Invalid User"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const role = decoded.role || "user";
    if (!decoded.userId || !decoded.sessionId || !["user", "admin", "operator"].includes(role)) {
      return next(unauthorized("Invalid session. Please login again."));
    }

    const roleFilter = role === "user"
      ? { $or: [{ role: "user" }, { role: { $exists: false } }] }
      : { role };
    const session = await Session.findOneAndUpdate({
      user: decoded.userId,
      ...roleFilter,
      sessionId: decoded.sessionId,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    }, {
      $set: { lastActive: new Date() },
    }).select("_id");

    if (!session) {
      return next(unauthorized("Session expired or revoked. Please login again."));
    }

    req.user = { ...decoded, role };
    return next();
  } catch (err) {
    if (
      err.name === "TokenExpiredError" ||
      err.name === "JsonWebTokenError" ||
      err.name === "NotBeforeError"
    ) {
      err.status = statusCode.UNAUTHORIZED;
      err.message =
        err.name === "TokenExpiredError"
          ? "Session expired. Please login again."
          : "Invalid session. Please login again.";
      err.extraDetails = "Please Login First";
    }

    return next(err);
  }
}

export default checkForAuth
//npm imports 
import bcrypt from "bcrypt";
import jwt  from 'jsonwebtoken'
import mongoose from "mongoose";
import { Readable } from "stream";

//Utils 
import statusCode from "../../utils/statusCodes.js";
import {
  deleteMedia,
  getCloudinaryImagePublicId,
  uploadMedia,
} from "../../services/cloudinaryService.js";

//Utility Functions
import { logActivity } from "../../controllers/admin/adminSettingsController.js";
import {
  createAuthSession,
  getActiveAuthSessions,
  revokeOtherAuthSession,
  revokeAuthSession,
  revokeOtherAuthSessions,
} from "../../utils/sessions/authSession.js";

//Modals
import User from "../../models/users/usersModel.js";


//Create a User 
export const createUser = async (req, res, next) => {
  try {
    const {
      email,
      fullName,
      password,
      gender,
      terms,
      city
    } = req.body;

    if (!req.verifiedEmail || req.verifiedEmail !== email) {
      const error = new Error("Email verification failed");
      error.status = statusCode.FORBIDDEN;
      return next(error);
    }

    // 2. Check existing email
    const isEmailExist = await User.findOne({ email });

    if (isEmailExist) {
      const error = new Error("Email already exists");
      error.statusCode = statusCode.CONFLICT;
      error.extraDetails = "Please log in or use another email address.";
      return next(error);
    }

    // 3. Hash password
    const hashPassword = await bcrypt.hash(password, 10);

    // 4. Create user
    await User.create({
      email,
      fullName,
      password: hashPassword,
      gender,
      terms,
      role: "user",
      city
    });

    return res.status(statusCode.CREATED).json({
      success: true,
      message: "User created successfully"
    });

  } catch (err) {
    if (err.code === 11000) {
      err.statusCode = statusCode.CONFLICT;
      err.message = "Email already exists";
    }

    return next(err);
  }
};

//Login the User
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      const error = new Error("Email and password are required");
      error.status = statusCode.BAD_REQUEST;
      error.extraDetails = "Please provide valid login credentials.";
      return next(error);
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      const error = new Error("Invalid email or password");
      error.status = statusCode.UNAUTHORIZED;
      error.extraDetails = "Please check your login credentials.";
      return next(error);
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      const error = new Error("Invalid email or password");
      error.status = statusCode.UNAUTHORIZED;
      error.extraDetails = "Please check your login credentials.";
      return next(error);
    }

    // Keep the database session and JWT expiration aligned.
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    );
    const sessionId = await createAuthSession(req, user._id, "user", expiresAt);

    const token = jwt.sign(
      {
        userId: user._id,
        role: "user",
        sessionId,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 6. Set authentication cookie
    const isProduction = process.env.NODE_ENV === "production";
    const cookieMaxAge = 7 * 24 * 60 * 60 * 1000;

    res.cookie("token", token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/",
      maxAge: cookieMaxAge,
      expires: expiresAt,
    });

    const { password: _, ...userData } = user.toObject();

    return res.status(statusCode.OK).json({
      success: true,
      message: "Logged in successfully",
      data: userData,
    });
  } catch (err) {
    return next(err);
  }
};

//Logout the User
export const logoutUser = async (req, res, next) => {
  try {
    await revokeAuthSession(req.user);
    const isProduction = process.env.NODE_ENV === "production";

    res.clearCookie("token", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/",
      expires: new Date(0),
    });

    return res.status(statusCode.OK).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return next(error);
  }
};

export const getAuthSessions = async (req, res, next) => {
  try {
    const sessions = await getActiveAuthSessions(req.user);

    return res.status(statusCode.OK).json({
      success: true,
      data: sessions.map(({ _id, sessionId, ...session }) => ({
        id: _id,
        ...session,
        isCurrent: sessionId === req.user.sessionId,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

export const revokeOtherSession = async (req, res, next) => {
  try {
    const { sessionRecordId } = req.params;
    if (!mongoose.isValidObjectId(sessionRecordId)) {
      const error = new Error("Invalid session identifier.");
      error.status = statusCode.BAD_REQUEST;
      return next(error);
    }

    const revoked = await revokeOtherAuthSession(req.user, sessionRecordId);
    if (!revoked) {
      const error = new Error("Active session not found.");
      error.status = statusCode.NOT_FOUND;
      return next(error);
    }

    return res.status(statusCode.OK).json({
      success: true,
      message: "Session logged out successfully.",
    });
  } catch (error) {
    return next(error);
  }
};

//Get current user
export const getCurrentUser =  async (req,res,next) => {

  try {
    const user = await User.findById(req.user.userId).select('-password')

    if(!user){
      const error = new Error('User not found')
      error.status = statusCode.UNAUTHORIZED
      error.extraDetails = 'This user is no longer available'

      return next(error)
    }

    res.status(statusCode.OK).json({
      success : true,
      data : user
    })
  } catch (err) {

  next(err)

  }
}

export const updateCurrentUserProfileImage = async (req, res, next) => {
  let uploadedImage;
  let saved = false;

  try {
    if (!["user", "admin"].includes(req.user?.role)) {
      const error = new Error("User or admin access required.");
      error.status = statusCode.FORBIDDEN;
      return next(error);
    }

    if (!req.file?.buffer) {
      const error = new Error("Choose a profile image to upload.");
      error.status = statusCode.BAD_REQUEST;
      return next(error);
    }

    const user = await User.findById(req.user.userId).select("+profileImagePublicId");
    if (!user) {
      const error = new Error("User not found.");
      error.status = statusCode.NOT_FOUND;
      return next(error);
    }

    const previousPublicId =
      user.profileImagePublicId ||
      getCloudinaryImagePublicId(user.profileImage || user.profilePhoto);
    uploadedImage = await uploadMedia(Readable.from([req.file.buffer]), "image");

    user.profileImage = uploadedImage.url;
    user.profileImagePublicId = uploadedImage.publicId;
    await user.save();
    saved = true;

    if (previousPublicId && previousPublicId !== uploadedImage.publicId) {
      try {
        await deleteMedia(previousPublicId);
      } catch (cleanupError) {
        console.error("Failed to remove replaced user profile image:", cleanupError);
      }
    }

    const userData = user.toObject();
    delete userData.password;
    delete userData.profileImagePublicId;

    return res.status(statusCode.OK).json({
      success: true,
      message: "Profile image updated successfully.",
      data: userData,
    });
  } catch (error) {
    if (uploadedImage?.publicId && !saved) {
      try {
        await deleteMedia(uploadedImage.publicId);
      } catch (cleanupError) {
        console.error("Failed to clean up an unsaved user profile image:", cleanupError);
      }
    }
    return next(error);
  }
};

//Update user password
export const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body ?? {};

    // Validate required fields
    if (
      typeof currentPassword !== "string" ||
      !currentPassword ||
      typeof newPassword !== "string" ||
      !newPassword ||
      typeof confirmPassword !== "string" ||
      !confirmPassword
    ) {
      const error = new Error("All password fields are required");
      error.statusCode = statusCode.BAD_REQUEST;
      return next(error);
    }

    // Check if new passwords match
    if (newPassword !== confirmPassword) {
      const error = new Error("New password and confirmation do not match");
      error.statusCode = statusCode.BAD_REQUEST;
      return next(error);
    }

    // Validate new password length
    if (newPassword.length < 8) {
      const error = new Error("New password must be at least 8 characters");
      error.statusCode = statusCode.BAD_REQUEST;
      return next(error);
    }

    // Get user with password
    const user = await User.findById(req.user.userId);

    if (!user) {
      const error = new Error("User not found");
      error.statusCode = statusCode.UNAUTHORIZED;
      error.extraDetails = "This user is no longer available";
      return next(error);
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      // Log failed password change attempt
      await logActivity(req.user, "Failed password change", "Security settings", "Failed");
      const error = new Error("Current password is incorrect");
      error.statusCode = statusCode.UNAUTHORIZED;
      error.extraDetails = "Please enter your correct current password";
      return next(error);
    }

    // Check if new password is different from current
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      const error = new Error("New password must be different from current password");
      error.statusCode = statusCode.BAD_REQUEST;
      return next(error);
    }

    // Hash and save new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();
    await revokeOtherAuthSessions(req.user);

    // Log successful password change
    await logActivity(req.user, "Changed password", "Security settings", "Success");

    return res.status(statusCode.OK).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (err) {
    // Log unexpected error
    await logActivity(req.user, "Error changing password", "Security settings", "Failed");
    next(err);
  }
};

// Change theme of the app 
export const updateThemePreference = async (req, res, next) => {
  try {
    const { themePreference } = req.body ?? {};

    if (!themePreference || !['light', 'dark', 'system'].includes(themePreference)) {
      const error = new Error("Invalid theme preference");
      error.statusCode = statusCode.BAD_REQUEST;
      error.extraDetails = "Theme preference must be 'light', 'dark', or 'system'";
      return next(error);
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { themePreference },
      { new: true, select: 'themePreference' }
    );

    if (!user) {
      const error = new Error("User not found");
      error.statusCode = statusCode.UNAUTHORIZED;
      error.extraDetails = "This user is no longer available";
      return next(error);
    }

    return res.status(statusCode.OK).json({
      success: true,
      message: "Theme preference updated successfully",
      data: { themePreference: user.themePreference },
    });
  } catch (err) {
    next(err);
  }
};

//Get the theme to show every time 
export const getThemePreference = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('themePreference');

    if (!user) {
      const error = new Error("User not found");
      error.statusCode = statusCode.UNAUTHORIZED;
      error.extraDetails = "This user is no longer available";
      return next(error);
    }

    return res.status(statusCode.OK).json({
      success: true,
      data: { themePreference: user.themePreference || 'system' },
    });
  } catch (err) {
    next(err);
  }
};


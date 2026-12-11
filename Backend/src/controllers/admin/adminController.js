import bcrypt from 'bcrypt'
import User from "../../models/users/usersModel.js";
import statusCode from '../../utils/statusCodes.js';
import jwt from 'jsonwebtoken';
import { createAuthSession, revokeAuthSession } from '../../utils/sessions/authSession.js';

export const createAdmin = async (req, res, next) => {
  try {
    const creator = await User.findById(req.user.userId).select("role adminRole");
    if (!creator || creator.role !== "admin" || creator.adminRole !== "Super Admin") {
      const error = new Error("Only super admins can create admin accounts");
      error.status = statusCode.FORBIDDEN;
      return next(error);
    }

    const {
      email,
      fullName,
      phone,
      password,
      role = "Admin",
      permissions = {},
      startDate,
      endDate,
    } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof fullName !== "string" ||
      typeof password !== "string"
    ) {
      return next(Object.assign(new Error("Full name, email and password are required"), {   
        status: statusCode.BAD_REQUEST,
      }));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = fullName.trim();
    const normalizedPhone = typeof phone === "string" ? phone.trim() : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return next(Object.assign(new Error("Enter a valid email address"), {
        status: statusCode.BAD_REQUEST,
      }));
    }
    if (normalizedName.length < 2 || normalizedName.length > 30) {
      return next(Object.assign(new Error("Full name must be between 2 and 30 characters"), {
        status: statusCode.BAD_REQUEST,
      }));
    }
    if (password.length < 8 || password.length > 30) {
      return next(Object.assign(new Error("Password must be between 8 and 30 characters"), {
        status: statusCode.BAD_REQUEST,
      }));
    }
    if (!["Super Admin", "Admin", "Moderator"].includes(role)) {
      return next(Object.assign(new Error("Select a valid admin role"), {
        status: statusCode.BAD_REQUEST,
      }));
    }
    if (!startDate || !endDate) {
      return next(Object.assign(new Error("Start date and end date are required"), {
        status: statusCode.BAD_REQUEST,
      }));
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return next(Object.assign(new Error("Enter valid start and end dates"), {
        status: statusCode.BAD_REQUEST,
      }));
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      const error = new Error("Email already exists");
      error.status = statusCode.CONFLICT;
      return next(error);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = await User.create({
      email: normalizedEmail,
      fullName: normalizedName,
      password: hashedPassword,
      gender: "Other",
      terms: true,
      role: "admin",
      adminRole: role,
      phone: normalizedPhone,
      permissions: {
        bookings: Boolean(permissions.bookings),
        trips: Boolean(permissions.trips),
        feedback: Boolean(permissions.feedback),
      },
      adminStartDate: start,
      adminEndDate: end,
    });

    const { password: _, ...adminData } = admin.toObject();
    return res.status(statusCode.CREATED).json({
      success: true,
      message: "Admin created successfully",
      data: adminData,
    });
  } catch (err) {
    if (err.code === 11000) {
      err.status = statusCode.CONFLICT;
      err.message = "Email already exists";
    }
    return next(err);
  }
};

export const loginAdmin = async (req, res, next) => {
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
    }).select("+password");

    // Same message for "no user", "wrong password" and "not an admin",
    // so nobody can find out which emails exist or who is an admin.
    
    const fail = () => {
      const error = new Error("Invalid email or password");
      error.status = statusCode.UNAUTHORIZED;
      error.extraDetails = "Please check your login credentials.";
      return next(error);
    };

    if (!user) return fail();

    const passwordHash =
      typeof user.password === "string" ? user.password : "";

    if (!passwordHash.startsWith("$2")) return fail();

    const isMatch = await bcrypt.compare(password, passwordHash);
    if (!isMatch) return fail();


    if (user.role !== "admin" && user.role !== "SuperAdmin"){

        const error = new Error('Unauthorized')
        error.status = statusCode.UNAUTHORIZED
        error.extraDetails = 'You are not allow to access this route'
        return next(error)
    } 

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); 
    const sessionId = await createAuthSession(req, user._id, "admin", expiresAt);
    const token = jwt.sign(
      { userId: user._id, role: user.role, sessionId },
      process.env.JWT_SECRET,
      { expiresIn: "1d" } // shorter than a normal user
    );

    const isProduction = process.env.NODE_ENV === "production";
    const cookieMaxAge = 24 * 60 * 60 * 1000; // 1 day to match JWT expiry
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
      message: "Admin logged in successfully",
      data: userData,
    });
  } catch (err) {
    return next(err);
  }
};

 
export const logoutAdmin = async (req, res, next) => {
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
  } catch (err) {
    return next(err);
  }
};

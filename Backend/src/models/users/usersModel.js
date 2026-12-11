
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [50, "Email cannot exceed 50 characters"],
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please enter a valid email address",
      ],
    },

    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [30, "Full name cannot exceed 30 characters"],
    },

    gender: {
      type: String,
      required: [true, "Gender is required"],
      enum: {
        values: ["Male", "Female", "Other"],
        message: "Please select a valid gender",
      },
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      maxlength: [60, "Password cannot exceed 60 characters"],
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    adminRole: {
      type: String,
      enum: ["Super Admin", "Admin", "Moderator"],
    },

    phone: {
      type: String,
      trim: true,
      match: [/^\+?[0-9]{10,15}$/, "Please enter a valid phone number"],
    },

    profilePhoto: {
      type: String,
      trim: true,
      default: "",
    },

    profileImage: {
      type: String,
      trim: true,
      default: "",
    },

    profileImagePublicId: {
      type: String,
      select: false,
      default: "",
    },

    permissions: {
      bookings: { type: Boolean, default: false },
      trips: { type: Boolean, default: false },
      feedback: { type: Boolean, default: false },
    },

    adminStartDate: {
      type: Date,
    },

    adminEndDate: {
      type: Date,
      validate: {
        validator(value) {
          return !value || !this.adminStartDate || value >= this.adminStartDate;
        },
        message: "Admin end date cannot be before the start date",
      },
    },

    terms: {
      type: Boolean,
      required: [true, "Terms acceptance is required"],
      validate: {
        validator: (value) => value === true,
        message: "You must accept the terms and conditions",
      },
    },

    themePreference: {
      type: String,
      enum: ["light", "dark", "system"],
      default: "system",
    },

    city: {
      type: String,
      trim: true,
      maxlength: [50, "City name cannot exceed 50 characters"],
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;

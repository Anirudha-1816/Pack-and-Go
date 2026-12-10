
import mongoose from "mongoose";
const { Schema } = mongoose;

/* =========================================
   FEEDBACK MEDIA SCHEMA
========================================= */

const feedbackMediaSchema = new Schema(
  {
    mediaType: {
      type: String,
      enum: ["image", "video"],
      required: true,
    },

    // Cloudinary secure URL
    url: {
      type: String,
      required: true,
      trim: true,
    },

    // Cloudinary public ID (for deletion)
    publicId: {
      type: String,
      required: true,
      trim: true,
    },

    mimeType: {
      type: String,
      trim: true,
    },

    // File size in bytes
    size: {
      type: Number,
      min: 0,
    },

    // Video duration in seconds
    duration: {
      type: Number,
      min: 0,
    },

    // Maintains the original upload order
    order: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    _id: false,
  }
);


/* =========================================
   MAIN FEEDBACK SCHEMA
========================================= */

const feedbackSchema = new Schema(
  {
    /* -------------------------------------
       USER INFORMATION
    ------------------------------------- */

    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },


    /* -------------------------------------
       RESOURCE INFORMATION
       Event categories are stored in the Trip collection too.
    ------------------------------------- */

    targetType: {
      type: String,
      enum: ["Trip", "Event"],
      required: true,
    },

    targetId: {
      type: Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },


    /* -------------------------------------
       FEEDBACK TYPE
    ------------------------------------- */

    feedbackType: {
      type: String,
      enum: ["NORMAL", "SPECIAL"],
      required: true,
    },


    /* -------------------------------------
       NORMAL FEEDBACK
    ------------------------------------- */

    rating: {
      type: Number,
      min: 1,
      max: 5,

      validate: {
        validator: function (value) {
          return value == null || Number.isInteger(value);
        },
        message: "Rating must be a whole number.",
      },
    },

    comment: {
      type: String,
      trim: true,
      maxlength: 2000,
    },


    /* -------------------------------------
       SPECIAL FEEDBACK
    ------------------------------------- */

    title: {
      type: String,
      trim: true,
      maxlength: 120,
    },

    media: {
      type: [feedbackMediaSchema],
      default: [],
    },


    /* -------------------------------------
       MODERATION & VISIBILITY
    ------------------------------------- */

    moderationStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },

    moderationNote: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    moderatedAt: {
      type: Date,
      default: null,
    },

    // Set by backend after verifying booking/participation
    isVerified: {
      type: Boolean,
      default: false,
    },
  },

  {
    timestamps: true,
  }
);


/* =========================================
   CONDITIONAL VALIDATION
========================================= */

feedbackSchema.pre("validate", function () {
  const isNormal = this.feedbackType === "NORMAL";
  const isSpecial = this.feedbackType === "SPECIAL";

  const hasComment =
    typeof this.comment === "string" &&
    this.comment.trim().length > 0;

  const hasTitle =
    typeof this.title === "string" &&
    this.title.trim().length > 0;

  // NORMAL FEEDBACK VALIDATION
  if (isNormal) {
    if (this.rating == null) {
      this.invalidate(
        "rating",
        "Rating is required for normal feedback."
      );
    }

    if (!hasComment) {
      this.invalidate(
        "comment",
        "Please write your feedback."
      );
    }

    if (hasTitle) {
      this.invalidate(
        "title",
        "Title is only allowed for special feedback."
      );
    }

    if (this.media && this.media.length > 0) {
      this.invalidate(
        "media",
        "Media is not allowed in normal feedback."
      );
    }
  }


  // SPECIAL FEEDBACK VALIDATION
  if (isSpecial) {
    if (this.rating != null) {
      this.invalidate(
        "rating",
        "Rating is not allowed in special feedback."
      );
    }

    if (hasComment) {
      this.invalidate(
        "comment",
        "Comment is not allowed in special feedback."
      );
    }

    if (!this.media || this.media.length === 0) {
      this.invalidate(
        "media",
        "At least one image or video is required."
      );
    }

    // Maximum 10 images/videos per feedback
    if (this.media && this.media.length > 10) {
      this.invalidate(
        "media",
        "You can upload a maximum of 10 media files."
      );
    }
  }
});


/* =========================================
   DATABASE INDEXES
========================================= */

// Fetch feedback for a particular Trip or Event
feedbackSchema.index({
  targetType: 1,
  targetId: 1,
  moderationStatus: 1,
  createdAt: -1,
});

// Fetch feedback submitted by a user
feedbackSchema.index({
  user: 1,
  createdAt: -1,
});

// One feedback per user per Trip/Event
feedbackSchema.index(
  {
    user: 1,
    targetType: 1,
    targetId: 1,
  },
  {
    unique: true,
    name: "unique_user_feedback_per_resource",
  }
);


/* =========================================
   EXPORT MODEL
========================================= */

const Feedback =
  mongoose.model("Feedback", feedbackSchema);

export default Feedback;

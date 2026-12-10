import Busboy from "busboy";
import statusCode from "../../utils/statusCodes.js";
import {
  deleteFeedbackMedia,
  uploadFeedbackMedia,
} from "../../services/feedbackMediaService.js";

const MAX_FILES = 10;
const MAX_FILE_BYTES = 100 * 1024 * 1024;
const ALLOWED_FIELDS = new Set(["targetType", "targetId", "title"]);

const requestError = (message, status = statusCode.BAD_REQUEST) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

async function removeUploadedMedia(media) {
  if (media.length === 0) return;
  try {
    await deleteFeedbackMedia(media);
  } catch (error) {
    console.error("Could not clean up feedback media uploads:", error);
  }
}

export function uploadFeedbackFiles(req, res, next) {
  if (!req.headers["content-type"]?.includes("multipart/form-data")) {
    return next(requestError("Content-Type must be multipart/form-data.", statusCode.UNSUPPORTED_MEDIA_TYPE));
  }

  let busboy;
  try {
    busboy = Busboy({
      headers: req.headers,
      limits: {
        files: MAX_FILES,
        fields: 3,
        fieldSize: 2048,
        fileSize: MAX_FILE_BYTES,
      },
    });
  } catch (error) {
    return next(requestError("Invalid multipart request."));
  }

  const fields = {};
  const uploads = [];
  let failure;

  const fail = (error) => {
    if (!failure) failure = error;
  };

  busboy.on("field", (name, value, info) => {
    if (!ALLOWED_FIELDS.has(name)) {
      fail(requestError(`Unexpected form field "${name}".`));
      return;
    }
    if (Object.prototype.hasOwnProperty.call(fields, name)) {
      fail(requestError(`Form field "${name}" must only be sent once.`));
      return;
    }
    if (info.valueTruncated) {
      fail(requestError(`Form field "${name}" is too long.`, statusCode.PAYLOAD_TOO_LARGE));
      return;
    }
    fields[name] = value;
  });

  busboy.on("file", (field, file, info) => {
    if (field !== "media") {
      fail(requestError('Uploaded files must use the "media" field.'));
      file.resume();
      return;
    }

    const mimeType = info.mimeType || "";
    if (!mimeType.startsWith("image/") && !mimeType.startsWith("video/")) {
      fail(requestError("Only image and video files are allowed.", statusCode.UNSUPPORTED_MEDIA_TYPE));
      file.resume();
      return;
    }

    const order = uploads.length;
    file.on("limit", () => {
      fail(requestError("A media file exceeds the 100 MB limit.", statusCode.PAYLOAD_TOO_LARGE));
    });

    uploads.push(
      uploadFeedbackMedia(file, { mimeType, order }).then(
        (media) => ({ status: "fulfilled", media }),
        (error) => ({ status: "rejected", error })
      )
    );
  });

  busboy.on("filesLimit", () => {
    fail(requestError(`You can upload at most ${MAX_FILES} files.`));
  });
  busboy.on("fieldsLimit", () => {
    fail(requestError("Too many form fields were sent."));
  });
  busboy.on("error", (error) => {
    fail(requestError("The multipart request could not be read."));
    console.error("Feedback multipart parser error:", error);
  });

  busboy.on("close", async () => {
    const results = await Promise.all(uploads);
    const uploadedMedia = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.media] : []
    );
    const rejectedUpload = results.find((result) => result.status === "rejected");

    if (rejectedUpload && !failure) {
      const uploadError = rejectedUpload.error;
      failure =
        uploadError.status
          ? uploadError
          : requestError("Feedback media upload failed. Please try again.", statusCode.BAD_GATEWAY);
    }

    if (uploadedMedia.some((media) => media.size === 0) && !failure) {
      failure = requestError("Empty media files are not allowed.");
    }
    if (uploads.length === 0 && !failure) {
      failure = requestError("Add at least one image or video.");
    }

    if (failure) {
      await removeUploadedMedia(uploadedMedia);
      return next(failure);
    }

    req.body = fields;
    req.feedbackMedia = uploadedMedia;
    return next();
  });

  req.pipe(busboy);
}

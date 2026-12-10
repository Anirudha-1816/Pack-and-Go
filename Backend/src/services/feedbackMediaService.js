import { Transform, pipeline } from "node:stream";
import cloudinary from "../configs/cloudinary.js";

const IMAGE_LIMIT = 10 * 1024 * 1024;
const VIDEO_LIMIT = 100 * 1024 * 1024;

export function uploadFeedbackMedia(file, { mimeType, order }) {
  const mediaType = mimeType.startsWith("image/")
    ? "image"
    : mimeType.startsWith("video/")
      ? "video"
      : null;

  if (!mediaType) {
    const error = new Error("Feedback files must be images or videos.");
    error.status = 415;
    return Promise.reject(error);
  }

  const maxBytes = mediaType === "image" ? IMAGE_LIMIT : VIDEO_LIMIT;

  return new Promise((resolve, reject) => {
    let size = 0;
    let settled = false;

    const settle = (callback, value) => {
      if (settled) return;
      settled = true;
      callback(value);
    };

    const sizeLimit = new Transform({
      transform(chunk, encoding, callback) {
        size += chunk.length;
        if (size > maxBytes) {
          const error = new Error(
            mediaType === "image"
              ? "Images must be 10 MB or smaller."
              : "Videos must be 100 MB or smaller."
          );
          error.status = 413;
          callback(error);
          return;
        }
        callback(null, chunk);
      },
    });

    const uploadStream = cloudinary.uploader.upload_stream(
      { resource_type: mediaType },
      (error, result) => {
        if (error) {
          settle(reject, error);
          return;
        }

        if (!result?.secure_url || !result.public_id) {
          settle(reject, new Error("Cloudinary returned an incomplete upload result."));
          return;
        }

        settle(resolve, {
          mediaType,
          url: result.secure_url,
          publicId: result.public_id,
          mimeType,
          size,
          order,
          ...(Number.isFinite(result.duration) ? { duration: result.duration } : {}),
        });
      }
    );

    pipeline(file, sizeLimit, uploadStream, (error) => {
      if (error) settle(reject, error);
    });
  });
}

export async function deleteFeedbackMedia(media) {
  const results = await Promise.allSettled(
    media.map((item) =>
      cloudinary.uploader.destroy(item.publicId, {
        resource_type: item.mediaType === "video" ? "video" : "image",
      })
    )
  );

  const failures = results.flatMap((result, index) => {
    if (result.status === "rejected") {
      return [result.reason];
    }
    if (!["ok", "not found"].includes(result.value?.result)) {
      return [new Error(`Cloudinary did not delete feedback media ${media[index].publicId}.`)];
    }
    return [];
  });

  if (failures.length > 0) {
    const error = new Error("Some uploaded feedback media could not be removed.");
    error.causes = failures;
    throw error;
  }
}

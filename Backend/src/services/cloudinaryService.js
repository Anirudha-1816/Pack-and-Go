import cloudinary from "../configs/cloudinary.js";

export const uploadMedia = (fileStream, resourceType = "auto") => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: resourceType },
      (error, result) => {
        if (error) return reject(error);

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
        });
      }
    );

    fileStream.pipe(stream);
  });
};

export const deleteMedia = (publicId) =>
  cloudinary.uploader.destroy(publicId, { resource_type: "image" });

export const getCloudinaryImagePublicId = (imageUrl) => {
  if (typeof imageUrl !== "string" || !imageUrl) return null;

  const match = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/.exec(imageUrl);
  const cloudName = cloudinary.config().cloud_name;
  if (!match || !cloudName || match[1] !== cloudName) return null;

  const segments = match[2].split(/[?#]/, 1)[0].split("/").filter(Boolean);
  const versionIndex = segments.findIndex((segment) => /^v\d+$/.test(segment));
  if (versionIndex < 0 || versionIndex === segments.length - 1) return null;

  const publicId = segments.slice(versionIndex + 1);
  publicId[publicId.length - 1] = publicId[publicId.length - 1].replace(/\.[^.]+$/, "");
  return publicId.join("/") || null;
};
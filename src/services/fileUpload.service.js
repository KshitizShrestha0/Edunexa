
import { Readable } from "node:stream";
import path from "node:path";
import cloudinary from "../config/cloudinary.js";

// Upload files with authenticated delivery
export const uploadFile = (file, folder = "edunexa") => {
  return new Promise((resolve, reject) => {
    const isPdf = file.mimetype === "application/pdf";
    const resourceType = isPdf ? "raw" : "image";

    const extension = path.extname(file.originalname)
      .replace(".", "")
      .toLowerCase();

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        type: "authenticated",
        use_filename: true,
        unique_filename: true
      },
      (error, result) => {
        if (error) return reject(error);

        if (!result) {
          return reject(new Error("Cloudinary upload failed."));
        }

        resolve({
          publicId: result.public_id,
          name: file.originalname,
          mimeType: file.mimetype,
          size: result.bytes,
          format: result.format || extension,
          resourceType: result.resource_type,
          deliveryType: result.type || "authenticated"
        });
      }
    );

    Readable.from(file.buffer).pipe(stream);
  });
};

// Generate temporary signed download URL
export const generatePrivateDownloadUrl = ({
  publicId,
  format,
  resourceType = "raw",
  expiresInSeconds = 300
}) => {
  if (
    !publicId ||
    !format ||
    !["image", "raw"].includes(resourceType) ||
    !Number.isInteger(expiresInSeconds) ||
    expiresInSeconds < 1 ||
    expiresInSeconds > 300
  ) {
    throw new Error("Invalid private download details.");
  }

  const expiresAt =
    Math.floor(Date.now() / 1000) + expiresInSeconds;

  return cloudinary.utils.private_download_url(
    publicId,
    format,
    {
      resource_type: resourceType,
      type: "authenticated",
      expires_at: expiresAt,
      attachment: true
    }
  );
};

// Delete uploaded file
export const deleteFile = async (
  publicId,
  resourceType = "image",
  deliveryType = "authenticated"
) => {
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    type: deliveryType,
    invalidate: true
  });
};

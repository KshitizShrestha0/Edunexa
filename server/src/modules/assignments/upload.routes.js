
import { Router } from "express";
import path from "node:path";
import { fileTypeFromBuffer } from "file-type";

import { authenticate } from "../../middleware/authenticate.js";
import upload from "../../middleware/upload.js";

import {
  uploadFile,
  deleteFile
} from "../../services/fileUpload.service.js";

const router = Router();

const allowedMimeTypes = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};

router.use(authenticate);

// Only students can upload assignment attachments
router.post(
  "/",
  (req, res, next) => {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can upload assignment attachments."
      });
    }

    next();
  },
  upload.array("files", 5),
  async (req, res) => {
    const uploadedFiles = [];

    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Please select at least one file."
        });
      }

      // Verify actual file content using file signatures
      for (const file of req.files) {
        const extension = path.extname(file.originalname).toLowerCase();
        const expectedMime = allowedMimeTypes[extension];

        if (!expectedMime) {
          return res.status(400).json({
            success: false,
            message: "Only PDF, JPG, PNG and WEBP files are allowed."
          });
        }

        const detectedType = await fileTypeFromBuffer(file.buffer);

        if (!detectedType || detectedType.mime !== expectedMime) {
          return res.status(400).json({
            success: false,
            message: "File content does not match its extension or is invalid."
          });
        }
      }

      // Upload verified files to Cloudinary
      for (const file of req.files) {
        const uploaded = await uploadFile(
          file,
          `edunexa/assignments/${req.user.userId}`
        );

        uploadedFiles.push(uploaded);
      }

      // Return only safe attachment metadata
      const safeFiles = uploadedFiles.map((file) => ({
        publicId: file.publicId,
        name: file.name,
        mimeType: file.mimeType,
        size: file.size,
        format: file.format,
        resourceType: file.resourceType,
        deliveryType: file.deliveryType
      }));

      return res.status(201).json({
        success: true,
        message: "Files uploaded successfully.",
        files: safeFiles
      });
    } catch (error) {
      console.error("File upload error:", error);

      // Clean up files uploaded before a later upload failed
      await Promise.allSettled(
        uploadedFiles.map((file) =>
          deleteFile(
            file.publicId,
            file.resourceType,
            file.deliveryType
          )
        )
      );

      return res.status(500).json({
        success: false,
        message: "File upload failed."
      });
    }
  }
);

export default router;


import multer from "multer";

const allowedTypes = [
  "application/pdf",
  "application/octet-stream",
  "image/jpeg",
  "image/png",
  "image/webp"
];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 5
  },

  fileFilter: (req, file, cb) => {
    const extension = file.originalname
      .split(".")
      .pop()
      .toLowerCase();

    const allowedExtensions = ["pdf", "jpg", "jpeg", "png", "webp"];

    if (!allowedExtensions.includes(extension)) {
      return cb(
        new Error("Only PDF, JPG, PNG and WEBP files are allowed.")
      );
    }

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new Error("Unsupported file MIME type.")
      );
    }

    cb(null, true);
  }
});

export default upload;

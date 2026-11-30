import multer from "multer";
import path from "node:path";

import {
  MAX_FILE_SIZE,
  MAX_FILES,
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  ALLOWED_FORMAT_LABEL
} from "../config/uploadConfig.js";

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || "").toLowerCase();

  const isAllowedExtension = ALLOWED_EXTENSIONS.includes(ext);
  const isAllowedMimeType = ALLOWED_MIME_TYPES.has(file.mimetype);

  if (!isAllowedExtension || !isAllowedMimeType) {
      const error = new Error(`Format file tidak didukung. Gunakan ${ALLOWED_FORMAT_LABEL}.`);

      error.status = 400;

      return cb(error);
    }

      cb(null, true);
  }

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
    fields: 100,
    parts: MAX_FILES + 120
  }
});

export default upload;
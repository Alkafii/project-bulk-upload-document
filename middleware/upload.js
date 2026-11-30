import multer from "multer";
import path from "node:path";

import {
    MAX_FILE_SIZE,
    MAX_FILES,
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES,
    ALLOWED_FORMAT_LABEL
} from "../config/uploadConfig.js";

function fileFilter(req, file, callback) {
    const extension = path
        .extname(file.originalname || "")
        .toLowerCase();

    const validExtension = ALLOWED_EXTENSIONS.includes(extension);
    const validMimeType = ALLOWED_MIME_TYPES.has(file.mimetype);

    if (!validExtension || !validMimeType) {
        const error = new Error(
            `Format file tidak didukung. Gunakan ${ALLOWED_FORMAT_LABEL}.`
        );

        error.status = 400;

        return callback(error);
    }

    return callback(null, true);
}

const upload = multer({
    storage: multer.memoryStorage(),

    fileFilter,

    limits: {
        fileSize: MAX_FILE_SIZE,
        files: MAX_FILES,
        fields: 100,
        parts: MAX_FILES + 120
    }
});

export default upload;
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

import {
    MAX_FILE_SIZE,
    MAX_FILES,
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES,
    ALLOWED_FORMAT_LABEL,
    getUploadMessage
} from "../config/uploadConfig.js";

const TEMP_UPLOAD_DIR = path.resolve(
    process.cwd(),
    "data",
    ".upload_tmp"
);

fs.mkdirSync(TEMP_UPLOAD_DIR, {
    recursive: true
});

const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, TEMP_UPLOAD_DIR);
    },

    filename: (req, file, callback) => {
        const extension = path
            .extname(file.originalname || "")
            .toLowerCase();

        callback(null, `${randomUUID()}${extension}`);
    }
});

function fileFilter(req, file, callback) {
    const extension = path
        .extname(file.originalname || "")
        .toLowerCase();

    const validExtension = ALLOWED_EXTENSIONS.includes(extension);
    const validMimeType = ALLOWED_MIME_TYPES.has(file.mimetype);

    if (!validExtension || !validMimeType) {
        const error = new Error(
            getUploadMessage("unsupportedExtension", {
                formats: ALLOWED_FORMAT_LABEL
            })
        );

        error.status = 400;
        return callback(error);
    }

    return callback(null, true);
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

export {
    TEMP_UPLOAD_DIR
};

export default upload;

import multer from "multer";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { TEMP_UPLOAD_DIR } from "../config/storage.js";

import {
    getUploadConfig,
    getUploadMessage
} from "../config/uploadConfig.js";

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

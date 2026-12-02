import multer from "multer";
import path from "node:path";

import {
    TEMP_UPLOAD_DIR
} from "../config/storage.js";

import { randomUUID } from "node:crypto";

import {
    getUploadConfig,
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

        callback(
            null,
            `${randomUUID()}${extension}`
        );

    }

});


function createUploadMiddleware(method, options) {

    return async (req, res, next) => {

        try {

            // Ambil konfigurasi terbaru dari database.
            const config = await getUploadConfig();

            // Simpan konfigurasi pada request agar dapat
            // digunakan oleh route dan error handler.
            req.uploadConfig = config;

            function fileFilter(req, file, callback) {

                const extension = path
                    .extname(file.originalname || "")
                    .toLowerCase();

                const validExtension =
                    config.allowedExtensions.includes(extension);

                const validMimeType =
                    config.allowedMimeTypes.has(file.mimetype);

                if (!validExtension || !validMimeType) {

                    const error = new Error(
                        getUploadMessage("unsupportedExtension", {
                            formats: config.allowedFormatLabel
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

                    fileSize: config.maxFileSize,

                    files: config.maxFiles,

                    fields: 100,

                    parts: config.maxFiles + 120

                }

            });


            let middleware;

            if (method === "array") {

                middleware = upload.array(
                    options.fieldName,
                    config.maxFiles
                );

            } else if (method === "fields") {

                const fields = options.fields.map(field => ({
                    name: field.name,
                    maxCount: config.maxFiles
                }));

                middleware = upload.fields(fields);

            } else {

                throw new Error(
                    "Metode upload tidak dikenal."
                );

            }

            middleware(req, res, next);

        } catch (err) {

            next(err);

        }

    };

}


const upload = {

    array(fieldName) {

        return createUploadMiddleware(
            "array",
            { fieldName }
        );

    },

    fields(fields) {

        return createUploadMiddleware(
            "fields",
            { fields }
        );

    }

};


export {
    TEMP_UPLOAD_DIR
};

export default upload;
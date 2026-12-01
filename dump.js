
import db from "./database.js";

export const UPLOAD_MESSAGES = {
    unsupportedExtension:
        "Format file yang diperbolehkan hanya {formats}.",

    emptyFile:
        "File tidak boleh kosong.",

    fileTooLarge:
        "Ukuran maksimal setiap file adalah {maxMB} MB.",

    maxFilesExceeded:
        "Maksimal {maxFiles} file dalam satu kali upload.",

    totalSizeExceeded:
        "Total ukuran seluruh file maksimal {maxTotalMB} MB.",

    noFileSelected:
        "Pilih setidaknya satu dokumen untuk diunggah.",

    emptyDocumentName:
        "Nama dokumen tidak boleh kosong.",

    invalidFileContent:
        "Isi file tidak sesuai dengan format dokumen yang dipilih."
};


export function getUploadMessage(key, values = {}) {

    let message = UPLOAD_MESSAGES[key];

    if (!message) {
        return "Terjadi kesalahan saat mengunggah dokumen.";
    }

    for (const [name, value] of Object.entries(values)) {
        message = message.replaceAll(
            `{${name}}`,
            String(value)
        );
    }

    return message;
}


export async function getUploadConfig() {

    const settingsResult = await db.query(
        `SELECT
            max_file_mb,
            max_files,
            max_total_mb
         FROM upload_settings
         WHERE id = 1`
    );

    const settings = settingsResult.rows[0];

    if (!settings) {
        throw new Error(
            "Konfigurasi upload tidak ditemukan di database."
        );
    }

    const extensionsResult = await db.query(
        `SELECT
            extension,
            mime_types
         FROM upload_allowed_extensions
         WHERE is_active = TRUE
         ORDER BY extension ASC`
    );

    const allowedFiles = extensionsResult.rows;

    if (allowedFiles.length === 0) {
        throw new Error(
            "Belum ada ekstensi dokumen yang diaktifkan."
        );
    }

    const maxMB = Number(settings.max_file_mb);
    const maxFiles = Number(settings.max_files);
    const maxTotalMB = Number(settings.max_total_mb);

    if (
        !Number.isSafeInteger(maxMB) ||
        !Number.isSafeInteger(maxFiles) ||
        !Number.isSafeInteger(maxTotalMB) ||
        maxMB <= 0 ||
        maxFiles <= 0 ||
        maxTotalMB < maxMB
    ) {
        throw new Error(
            "Konfigurasi upload di database tidak valid."
        );
    }

    const allowedExtensions = allowedFiles.map(
        item => item.extension.toLowerCase()
    );

    const allowedMimeTypes = new Set(
        allowedFiles.flatMap(item => item.mime_types || [])
    );

    return {

        maxMB,

        maxFiles,

        maxTotalMB,

        maxFileSize: maxMB * 1024 * 1024,

        maxTotalSize: maxTotalMB * 1024 * 1024,

        allowedFiles,

        allowedExtensions,

        allowedMimeTypes,

        allowedAccept: allowedExtensions.join(","),

        allowedFormatLabel: allowedExtensions
            .map(extension => extension.replace(".", "").toUpperCase())
            .join(", ")

    };
}








import multer from "multer";
import path from "node:path";
import fs from "node:fs";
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








import {
    getUploadConfig,
    UPLOAD_MESSAGES,
    getUploadMessage
} from "../config/uploadConfig.js";









async function validateUploadBatch(files, config) {

    if (!files?.length) {
        throw new Error(
            getUploadMessage("noFileSelected")
        );
    }

    if (files.length > config.maxFiles) {
        throw new Error(
            getUploadMessage("maxFilesExceeded", {
                maxFiles: config.maxFiles
            })
        );
    }

    const total = files.reduce(
        (sum, file) => sum + file.size,
        0
    );

    if (total > config.maxTotalSize) {
        throw new Error(
            getUploadMessage("totalSizeExceeded", {
                maxTotalMB: config.maxTotalMB
            })
        );
    }

    for (const file of files) {

        if (file.size > config.maxFileSize) {
            throw new Error(
                getUploadMessage("fileTooLarge", {
                    maxMB: config.maxMB
                })
            );
        }

        const extension = path
            .extname(file.originalname || "")
            .toLowerCase();

        if (!config.allowedExtensions.includes(extension)) {
            throw new Error(
                getUploadMessage("unsupportedExtension", {
                    formats: config.allowedFormatLabel
                })
            );
        }

    }

    await validateFileSignatures(files);

}










router.get("/upload", checkAuth, async (req, res) => {

    try {

        const config = await getUploadConfig();

        return res.render("upload.ejs", {

            successMessage: req.flash("success")[0] || "",

            errorMessage: req.flash("error")[0] || "",

            maxMB: config.maxMB,

            maxFiles: config.maxFiles,

            maxTotalMB: config.maxTotalMB,

            allowedExtensions: config.allowedExtensions,

            allowedAccept: config.allowedAccept,

            allowedFormatLabel: config.allowedFormatLabel,

            uploadMessages: UPLOAD_MESSAGES

        });

    } catch (err) {

        console.error("GET /upload error:", err);

        return res.status(500).send(
            "Gagal mengambil konfigurasi upload."
        );

    }

});









router.post(
    "/upload",
    checkAuth,
    upload.array("documents"),
    async (req, res) => {
    
    
    
    
    
    
    
    
    
    
    
    
await validateUploadBatch(
    files,
    req.uploadConfig
);









accept="${uploadConfig.allowedAccept}"












maxMB: uploadConfig.maxMB,

maxFiles: uploadConfig.maxFiles,

maxTotalMB: uploadConfig.maxTotalMB,

allowedExtensions: uploadConfig.allowedExtensions,

allowedAccept: uploadConfig.allowedAccept,

allowedFormatLabel: uploadConfig.allowedFormatLabel,

uploadMessages: UPLOAD_MESSAGES












router.post(
    "/update_data",
    checkAuth,
    upload.fields([
        { name: "newDocuments" },
        { name: "replacementFiles" }
    ]),
    
    
    
    
    
    
    
    
    
    
const config = req.uploadConfig;

if (totalFiles.length > config.maxFiles) {
    throw new Error(
        getUploadMessage("maxFilesExceeded", {
            maxFiles: config.maxFiles
        })
    );
}











if (totalFileSize > config.maxTotalSize) {
    throw new Error(
        getUploadMessage("totalSizeExceeded", {
            maxTotalMB: config.maxTotalMB
        })
    );
}











for (const file of totalFiles) {

    if (file.size > config.maxFileSize) {
        throw new Error(
            getUploadMessage("fileTooLarge", {
                maxMB: config.maxMB
            })
        );
    }

}









import {
    getUploadMessage
} from "./config/uploadConfig.js";









case "LIMIT_FILE_COUNT":
    message = getUploadMessage("maxFilesExceeded", {
        maxFiles: req.uploadConfig?.maxFiles ?? "tidak diketahui"
    });
    break;
    
    
    
    
    
    
    
    
    





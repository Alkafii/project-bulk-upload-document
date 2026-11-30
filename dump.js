
import multer from "multer";
import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

import {
    MAX_FILE_SIZE,
    MAX_FILES,
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES,
    ALLOWED_FORMAT_LABEL
} from "../config/uploadConfig.js";

const TEMP_UPLOAD_DIR = path.join(
    os.tmpdir(),
    "project-bulk-upload-document"
);

// Pastikan folder temporary tersedia.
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
            `Format file tidak didukung. Gunakan ${ALLOWED_FORMAT_LABEL}.`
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









async function writeUploadedFile(file, folderPath) {
    const originalName = safeOriginalName(file.originalname);
    const extension = path.extname(originalName).toLowerCase();

    const storedFilename = `${randomUUID()}${extension}`;

    const destinationPath = path.join(
        folderPath,
        storedFilename
    );

    await fs.rename(file.path, destinationPath);

    return {
        document_name: "",
        original_filename: originalName,
        stored_filename: storedFilename,
        mime_type: file.mimetype,
        file_size: file.size
    };
}







async function cleanupTemporaryFiles(files = []) {
    for (const file of files) {
        if (!file?.path) continue;

        try {
            await fs.unlink(file.path);
        } catch (error) {
            if (error.code !== "ENOENT") {
                console.error(
                    "Gagal membersihkan file sementara:",
                    error
                );
            }
        }
    }
}









finally {
    await cleanupTemporaryFiles(req.files || []);

    if (client) {
        client.release();
    }
}






finally {
    await cleanupTemporaryFiles([
        ...(req.files?.newDocuments || []),
        ...(req.files?.replacementFiles || [])
    ]);

    client?.release();
}









const TEMP_UPLOAD_DIR = path.resolve(
    process.cwd(),
    "data",
    ".upload_tmp"
);









data/.upload_tmp/






if (i !== docs.rows.length - 1) {
    rowClass = "border-bottom pb-3 mb-3";
}





console.error("POST /delete_file error:", err);








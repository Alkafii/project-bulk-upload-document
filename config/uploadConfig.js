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
         FROM upload_config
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
        allowedFiles.flatMap(item => {
            if (Array.isArray(item.mime_types)) {
                return item.mime_types;
            }

            try {
                return JSON.parse(item.mime_types || "[]");
            } catch {
                return [];
            }
        })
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
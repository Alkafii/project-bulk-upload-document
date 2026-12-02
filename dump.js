
import fs from "node:fs";
import path from "node:path";

// Ambil lokasi penyimpanan dari environment variable.
// Jika tidak tersedia, gunakan lokasi lokal untuk development.
const configuredDataRoot = process.env.UPLOAD_DATA_DIR?.trim();

if (
    configuredDataRoot &&
    !path.isAbsolute(configuredDataRoot)
) {
    throw new Error(
        "UPLOAD_DATA_DIR harus menggunakan absolute path."
    );
}

const DATA_ROOT = configuredDataRoot ||
    path.resolve(process.cwd(), "data");

// Folder penyimpanan permanen.
const STORAGE_ROOT = path.join(
    DATA_ROOT,
    "uploaded_file"
);

// Folder penyimpanan sementara.
const TEMP_UPLOAD_DIR = path.join(
    DATA_ROOT,
    ".upload_tmp"
);

// Pastikan folder tersedia saat aplikasi dijalankan.
fs.mkdirSync(STORAGE_ROOT, {
    recursive: true
});

fs.mkdirSync(TEMP_UPLOAD_DIR, {
    recursive: true
});

export {
    DATA_ROOT,
    STORAGE_ROOT,
    TEMP_UPLOAD_DIR
};







import {
    STORAGE_ROOT
} from "../config/storage.js";m








import {
    TEMP_UPLOAD_DIR
} from "../config/storage.js";


export const MAX_MB = 3;
export const MAX_FILE_SIZE = MAX_MB * 1024 * 1024;

export const MAX_FILES = 100;

export const MAX_TOTAL_MB = 100;
export const MAX_TOTAL_SIZE = MAX_TOTAL_MB * 1024 * 1024;

export const ALLOWED_FILES = [
  {
    extension: ".pdf",
    mimeTypes: ["application/pdf"]
  },
  {
    extension: ".doc",
    mimeTypes: ["application/msword"]
  },
  {
    extension: ".docx",
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ]
  },
  {
    extension: ".xls",
    mimeTypes: ["application/vnd.ms-excel"]
  },
  {
    extension: ".xlsx",
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ]
  },
  {
    extension: ".csv",
    mimeTypes: [
      "text/csv",
      "application/csv",
      "application/vnd.ms-excel"
    ]
  }
];

export const ALLOWED_EXTENSIONS = ALLOWED_FILES.map(
  file => file.extension
);

export const ALLOWED_MIME_TYPES = new Set(
  ALLOWED_FILES.flatMap(file => file.mimeTypes)
);

export const ALLOWED_ACCEPT = ALLOWED_EXTENSIONS.join(",");

export const ALLOWED_FORMAT_LABEL = ALLOWED_EXTENSIONS
  .map(extension => extension.replace(".", "").toUpperCase())
  .join(", ");

export const UPLOAD_MESSAGES = {
    unsupportedExtension:
        "Format file tidak didukung. Format yang diperbolehkan: {formats}.",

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
        "Isi file tidak sesuai dengan format dokumen yang dipilih.",

    invalidFileContent:
        "Isi file tidak sesuai dengan format yang digunakan."
};

export function getUploadMessage(key, values = {}) {
    let message = UPLOAD_MESSAGES[key];

    if (!message) {
        return "Terjadi kesalahan saat mengunggah dokumen.";
    }

    for (const [name, value] of Object.entries(values)) {
        message = message.replaceAll(`{${name}}`, String(value));
    }

    return message;
}
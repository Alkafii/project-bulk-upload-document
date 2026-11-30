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
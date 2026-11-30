
export const MAX_MB = 3;
export const MAX_FILE_SIZE = MAX_MB * 1024 * 1024;

export const MAX_FILES = 100;

export const MAX_TOTAL_MB = 100;
export const MAX_TOTAL_SIZE = MAX_TOTAL_MB * 1024 * 1024;

// Centralized allowed file types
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

// Automatically generate extension list
export const ALLOWED_EXTENSIONS = ALLOWED_FILES.map(
  file => file.extension
);

// Automatically generate MIME type list
export const ALLOWED_MIME_TYPES = new Set(
  ALLOWED_FILES.flatMap(file => file.mimeTypes)
);

// Automatically generate HTML accept attribute
export const ALLOWED_ACCEPT = ALLOWED_EXTENSIONS.join(",");

// Automatically generate display format
export const ALLOWED_FORMAT_LABEL = ALLOWED_EXTENSIONS
  .map(extension => extension.replace(".", "").toUpperCase())
  .join(", ");






import multer from "multer";
import path from "node:path";

import {
  MAX_FILE_SIZE,
  MAX_FILES,
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  ALLOWED_FORMAT_LABEL
} from "../config/uploadConfig.js";

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || "").toLowerCase();

  const isAllowedExtension = ALLOWED_EXTENSIONS.includes(ext);
  const isAllowedMimeType = ALLOWED_MIME_TYPES.has(file.mimetype);

  if (!isAllowedExtension || !isAllowedMimeType) {
    return cb(
      new Error(
        `Format file tidak didukung. Gunakan ${ALLOWED_FORMAT_LABEL}.`
      )
    );
  }

  cb(null, true);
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

export default upload;








import {
  ALLOWED_EXTENSIONS,
  ALLOWED_ACCEPT,
  ALLOWED_FORMAT_LABEL
} from "../config/uploadConfig.js";






allowedExtensions: ALLOWED_EXTENSIONS,
allowedAccept: ALLOWED_ACCEPT,
allowedFormatLabel: ALLOWED_FORMAT_LABEL





<input
    type="file"
    id="<%= inputId %>"
    multiple
    accept="<%= allowedAccept %>"
    hidden
>






<div class="small text-muted mt-2">
    Formats: <%= allowedFormatLabel %>.
    Max. <%= maxMB %> MB per file,
    <%= maxTotalMB %> MB total,
    up to <%= maxFiles %> files per process.
</div>








const maxFiles = Number("<%= maxFiles %>");
const allowed = <%- JSON.stringify(allowedExtensions.map(ext => ext.slice(1))) %>;






const allowed = <%- JSON.stringify(allowedExtensions.map(ext => ext.slice(1))) %>;








accept="${ALLOWED_ACCEPT}"












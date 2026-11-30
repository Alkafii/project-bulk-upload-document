const maxFile = Number(form.dataset.maxFileSize);
const maxTotal = Number(form.dataset.maxTotalSize);
const maxFiles = Number(form.dataset.maxFiles);





const maxFile = Number(form.dataset.maxFileSize);
const maxTotal = Number(form.dataset.maxTotalSize);
const maxFiles = Number(form.dataset.maxFiles);






if (files.length === 0) {
    throw new Error(
        getUploadMessage("noFileSelected")
    );
}





throw new Error(
    getUploadMessage("unsupportedExtension", {
        formats: ALLOWED_FORMAT_LABEL
    })
);






throw new Error(
    getUploadMessage("emptyFile")
);







import {
    MAX_FILE_SIZE,
    MAX_FILES,
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES,
    ALLOWED_FORMAT_LABEL,
    getUploadMessage
} from "../config/uploadConfig.js";






const error = new Error(
    getUploadMessage("unsupportedExtension", {
        formats: ALLOWED_FORMAT_LABEL
    })
);







import {
    MAX_MB,
    MAX_FILES,
    getUploadMessage
} from "./config/uploadConfig.js";








message = getUploadMessage("fileTooLarge", {
    maxMB: MAX_MB
});







message = getUploadMessage("maxFilesExceeded", {
    maxFiles: MAX_FILES
});









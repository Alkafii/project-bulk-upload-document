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
        "Pilih setidaknya satu dokumen untuk diunggah."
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






import {
    MAX_MB,
    MAX_FILES,
    MAX_TOTAL_SIZE,
    MAX_TOTAL_MB,
    ALLOWED_EXTENSIONS,
    ALLOWED_ACCEPT,
    ALLOWED_FORMAT_LABEL,
    UPLOAD_MESSAGES,
    getUploadMessage
} from "../config/uploadConfig.js";








uploadMessages: UPLOAD_MESSAGES,







router.get("/upload", checkAuth, (req, res) => {
    res.render("upload.ejs", {
        successMessage: req.flash("success")[0] || "",
        errorMessage: req.flash("error")[0] || "",

        maxMB: MAX_MB,
        maxFiles: MAX_FILES,
        maxTotalMB: MAX_TOTAL_MB,

        allowedExtensions: ALLOWED_EXTENSIONS,
        allowedAccept: ALLOWED_ACCEPT,
        allowedFormatLabel: ALLOWED_FORMAT_LABEL,

        uploadMessages: UPLOAD_MESSAGES
    });
});









uploadMessages: UPLOAD_MESSAGES










const messages = <%- JSON.stringify(uploadMessages) %>;

function getMessage(key) {
    return messages[key]
        .replaceAll("{formats}", "<%= allowedFormatLabel %>")
        .replaceAll("{maxMB}", String(maxFile / 1048576))
        .replaceAll("{maxFiles}", String(maxFiles))
        .replaceAll("{maxTotalMB}", String(maxTotal / 1048576));
}








function addFiles(files) {
    if (isUploading) return;

    for (const file of Array.from(files || [])) {
        const ext = file.name.split(".").pop().toLowerCase();

        if (!allowed.includes(ext)) {
            triggerFlashError(getMessage("unsupportedExtension"));
            continue;
        }

        if (file.size === 0) {
            triggerFlashError(getMessage("emptyFile"));
            continue;
        }

        if (file.size > maxFile) {
            triggerFlashError(getMessage("fileTooLarge"));
            continue;
        }

        if (selected.length >= maxFiles) {
            triggerFlashError(getMessage("maxFilesExceeded"));
            break;
        }

        if (getTotalSize() + file.size > maxTotal) {
            triggerFlashError(getMessage("totalSizeExceeded"));
            break;
        }

        selected.push({
            file,
            name: file.name
                .replace(/\.[^.]+$/, "")
                .replace(/[_-]+/g, " ")
                .trim()
        });
    }

    input.value = "";
    render();
}









const allowed = JSON.parse(form.dataset.allowedExtensions);








const messages = <%- JSON.stringify(uploadMessages) %>;

function getMessage(key) {
    return messages[key]
        .replaceAll("{formats}", "<%= allowedFormatLabel %>")
        .replaceAll("{maxMB}", String(maxFile / 1048576))
        .replaceAll("{maxFiles}", String(maxFiles))
        .replaceAll("{maxTotalMB}", String(maxTotal / 1048576));
}








function addFiles(files) {
    for (const file of Array.from(files || [])) {
        const ext = file.name.split(".").pop().toLowerCase();

        if (!allowed.includes(ext)) {
            showAlertMessage(getMessage("unsupportedExtension"), "error");
            continue;
        }

        if (file.size === 0) {
            showAlertMessage(getMessage("emptyFile"), "error");
            continue;
        }

        if (file.size > maxFile) {
            showAlertMessage(getMessage("fileTooLarge"), "error");
            continue;
        }

        if (added.length >= maxFiles) {
            showAlertMessage(getMessage("maxFilesExceeded"), "error");
            break;
        }

        if (getAddedTotalSize() + file.size > maxTotal) {
            showAlertMessage(getMessage("totalSizeExceeded"), "error");
            break;
        }

        added.push({
            file,
            name: nameOf(file)
        });
    }

    input.value = "";
    render();
}








if (replacements.length > maxFiles) {
    showAlertMessage(getMessage("maxFilesExceeded"), "error");
    return;
}








if (replacementSize > maxTotal) {
    showAlertMessage(getMessage("totalSizeExceeded"), "error");
    return;
}









if (replacements.some(function(fileInput) {
    return fileInput.files[0].size > maxFile;
})) {
    showAlertMessage(getMessage("fileTooLarge"), "error");
    return;
}









if (added.some(function(item) {
    return !item.name.trim();
})) {
    showAlertMessage(getMessage("emptyDocumentName"), "error");
    return;
}








if (files.length === 0) {
    throw new Error(
        getUploadMessage("noFileSelected")
    );
}









if (totalFiles.length > MAX_FILES) {
    throw new Error(
        getUploadMessage("maxFilesExceeded", {
            maxFiles: MAX_FILES
        })
    );
}

if (
    totalFiles.reduce((sum, file) => sum + file.size, 0) >
    MAX_TOTAL_SIZE
) {
    throw new Error(
        getUploadMessage("totalSizeExceeded", {
            maxTotalMB: MAX_TOTAL_MB
        })
    );
}




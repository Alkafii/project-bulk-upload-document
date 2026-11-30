emptyDocumentName:
    "Nama dokumen tidak boleh kosong."
    
    
    
    
    
    
    
    
<form
    id="uploadForm"
    action="/upload"
    method="POST"
    enctype="multipart/form-data"
    class="card shadow-sm border-0"
    data-allowed-extensions='<%= JSON.stringify(allowedExtensions.map(ext => ext.slice(1))) %>'
    data-max-file-size="<%= maxMB * 1024 * 1024 %>"
    data-max-total-size="<%= maxTotalMB * 1024 * 1024 %>"
    data-max-files="<%= maxFiles %>"
    data-allowed-format-label="<%= allowedFormatLabel %>"
    data-upload-messages='<%= JSON.stringify(uploadMessages) %>'
>








const maxFile = Number(form.dataset.maxFileSize);
const maxTotal = Number(form.dataset.maxTotalSize);
const maxFiles = Number(form.dataset.maxFiles);

const allowed = JSON.parse(form.dataset.allowedExtensions);
const messages = JSON.parse(form.dataset.uploadMessages);

function getMessage(key) {
    const template =
        messages[key] ||
        "Terjadi kesalahan saat mengunggah dokumen.";

    return template
        .replaceAll("{formats}", form.dataset.allowedFormatLabel)
        .replaceAll("{maxMB}", String(maxFile / 1048576))
        .replaceAll("{maxFiles}", String(maxFiles))
        .replaceAll("{maxTotalMB}", String(maxTotal / 1048576));
}








<form
    id="editForm"
    action="/update_data?id=<%= integration.id %>"
    method="POST"
    enctype="multipart/form-data"
    data-allowed-extensions='<%= JSON.stringify(allowedExtensions.map(ext => ext.slice(1))) %>'
    data-max-file-size="<%= maxMB * 1024 * 1024 %>"
    data-max-total-size="<%= maxTotalMB * 1024 * 1024 %>"
    data-max-files="<%= maxFiles %>"
    data-allowed-format-label="<%= allowedFormatLabel %>"
    data-upload-messages='<%= JSON.stringify(uploadMessages) %>'
>









const maxFile = Number(form.dataset.maxFileSize);
const maxTotal = Number(form.dataset.maxTotalSize);
const maxFiles = Number(form.dataset.maxFiles);

const allowed = JSON.parse(form.dataset.allowedExtensions);
const messages = JSON.parse(form.dataset.uploadMessages);

function getMessage(key) {
    const template =
        messages[key] ||
        "Terjadi kesalahan saat mengunggah dokumen.";

    return template
        .replaceAll("{formats}", form.dataset.allowedFormatLabel)
        .replaceAll("{maxMB}", String(maxFile / 1048576))
        .replaceAll("{maxFiles}", String(maxFiles))
        .replaceAll("{maxTotalMB}", String(maxTotal / 1048576));
}







if (added.length > maxFiles) {
    showAlertMessage(
        getMessage("maxFilesExceeded"),
        "error"
    );
    return;
}

if (getAddedTotalSize() > maxTotal) {
    showAlertMessage(
        getMessage("totalSizeExceeded"),
        "error"
    );
    return;
}








const files = req.files || [];

if (files.length === 0) {
    throw new Error(
        getUploadMessage("noFileSelected")
    );
}

await validateUploadBatch(files);








if (!files?.length) {
    throw new Error(
        getUploadMessage("noFileSelected")
    );
}

if (files.length > MAX_FILES) {
    throw new Error(
        getUploadMessage("maxFilesExceeded", {
            maxFiles: MAX_FILES
        })
    );
}

const total = files.reduce(
    (sum, file) => sum + file.size,
    0
);

if (total > MAX_TOTAL_SIZE) {
    throw new Error(
        getUploadMessage("totalSizeExceeded", {
            maxTotalMB: MAX_TOTAL_MB
        })
    );
}


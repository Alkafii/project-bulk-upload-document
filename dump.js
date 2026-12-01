return res.render("update_data.ejs", {
    integration,

    documentsHTML,
    totalDocuments: documents.length,

    maxMB: uploadConfig.maxMB,
    maxFiles: uploadConfig.maxFiles,
    maxTotalMB: uploadConfig.maxTotalMB,

    allowedExtensions: uploadConfig.allowedExtensions,
    allowedAccept: uploadConfig.allowedAccept,
    allowedFormatLabel: uploadConfig.allowedFormatLabel,

    uploadMessages: UPLOAD_MESSAGES,

    successMessage,
    errorMessage
});






for (const file of totalFiles) {
    const extension = path.extname(
        file.originalname || ""
    ).toLowerCase();

    if (!config.allowedExtensions.includes(extension)) {
        throw new Error(
            getUploadMessage("unsupportedExtension", {
                formats: config.allowedFormatLabel
            })
        );
    }
}










const hasMetadataChanges =
    institution !== integration.name ||
    apiName !== integration.api_name;

const hasDocumentChanges =
    deleteIds.length > 0 ||
    replacementFiles.length > 0 ||
    newFiles.length > 0;

if (!hasMetadataChanges && !hasDocumentChanges) {
    throw new Error(
        "Tidak ada perubahan yang perlu disimpan."
    );
}










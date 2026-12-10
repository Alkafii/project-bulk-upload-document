const newFiles = req.files?.newDocuments || [];
const replacementFiles = req.files?.replacementFiles || [];

// ID dokumen yang dipilih untuk dihapus
const deleteIds = ensureArray(
    req.body.deleteDocumentIds
).map(value => Number(value));

if (
    deleteIds.some(id =>
        !Number.isSafeInteger(id) || id <= 0
    )
) {
    throw new Error("ID dokumen yang akan dihapus tidak valid.");
}
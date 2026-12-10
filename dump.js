documentSelect.addEventListener("change", function() {
    item.workflowDocumentId = this.value;

    const selectedOption = this.options[this.selectedIndex];

    item.name = selectedOption
        ? selectedOption.text.trim()
        : "";
});




data.delete("newDocuments");
data.delete("newWorkflowDocumentIds");
data.delete("newLegacyDocumentNames");
data.delete("replacementDocumentIds");






for (const item of added) {
    data.append(
        "newDocuments",
        item.file,
        item.file.name
    );

    if (item.workflowDocumentId) {
        data.append(
            "newWorkflowDocumentIds",
            item.workflowDocumentId
        );
    } else {
        data.append(
            "newLegacyDocumentNames",
            item.name
        );
    }
}












let workflowProgress = null;
let activeStage = null;
let activeDocumentMap = new Map();

if (newFiles.length > 0) {
    workflowProgress =
        await getIntegrationWorkflowProgress(id);

    if (workflowProgress) {
        activeStage = workflowProgress.activeStage;

        if (!activeStage) {
            throw new Error(
                "Seluruh tahapan workflow telah selesai. Tidak ada tahapan aktif untuk menerima dokumen baru."
            );
        }

        activeDocumentMap = new Map(
            activeStage.documents.map(document => [
                String(document.id),
                document
            ])
        );
    }
}

const newWorkflowDocumentIds = ensureArray(
    req.body.newWorkflowDocumentIds
).map(value => String(value).trim());

const newLegacyDocumentNames = ensureArray(
    req.body.newLegacyDocumentNames
).map(value => text(value, 255));

const selectedDocuments = [];

if (newFiles.length > 0) {

    if (workflowProgress) {

        if (
            newWorkflowDocumentIds.length !== newFiles.length ||
            newLegacyDocumentNames.length > 0
        ) {
            throw new Error(
                "Jumlah atau jenis dokumen workflow tidak sesuai dengan file yang diunggah."
            );
        }

        for (const documentId of newWorkflowDocumentIds) {
            if (!/^[1-9]\d*$/.test(documentId)) {
                throw new Error(
                    "ID jenis dokumen tidak valid."
                );
            }

            const selectedDocument =
                activeDocumentMap.get(documentId);

            if (!selectedDocument) {
                throw new Error(
                    "Jenis dokumen tidak valid atau bukan bagian dari tahapan workflow aktif."
                );
            }

            selectedDocuments.push({
                name: selectedDocument.name,
                id: selectedDocument.id
            });
        }

    } else {

        if (
            newLegacyDocumentNames.length !== newFiles.length ||
            newWorkflowDocumentIds.length > 0
        ) {
            throw new Error(
                "Jumlah nama dokumen tidak sesuai dengan jumlah file."
            );
        }

        for (const documentName of newLegacyDocumentNames) {
            if (!documentName) {
                throw new Error(
                    "Nama dokumen wajib diisi."
                );
            }

            selectedDocuments.push({
                name: documentName,
                id: null
            });
        }
    }
}

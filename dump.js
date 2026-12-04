data.delete("newDocuments");
data.delete("newDocumentNames");
data.delete("newWorkflowDocumentIds");
data.delete("replacementDocumentIds");


data.append(
    "newWorkflowDocumentIds",
    item.workflowDocumentId
);



const newWorkflowDocumentIds = ensureArray(
    req.body.newWorkflowDocumentIds
).map(value => String(value).trim());




if (newWorkflowDocumentIds.length !== newFiles.length) {
    throw new Error(
        "Jumlah jenis dokumen tidak sesuai dengan jumlah file."
    );
}

for (const workflowDocumentId of newWorkflowDocumentIds) {
    if (!/^[1-9]\d*$/.test(workflowDocumentId)) {
        throw new Error("Jenis dokumen tidak valid.");
    }
}




const workflowProgress =
    await getIntegrationWorkflowProgress(id);

const activeStage = workflowProgress.activeStage;

const activeDocumentMap = new Map(
    (activeStage?.documents || []).map(document => [
        String(document.id),
        document
    ])
);

if (newFiles.length > 0 && !activeStage) {
    throw new Error(
        "Seluruh tahapan workflow sudah selesai. Tidak dapat menambahkan dokumen baru."
    );
}

for (const workflowDocumentId of newWorkflowDocumentIds) {
    if (!activeDocumentMap.has(workflowDocumentId)) {
        throw new Error(
            "Jenis dokumen tidak valid atau bukan bagian dari tahapan aktif."
        );
    }
}





for (let i = 0; i < newFiles.length; i++) {
    const metadata = await writeUploadedFile(
        newFiles[i],
        folderPath
    );

    filesWritten.push(metadata.stored_filename);

    const selectedDocument = activeDocumentMap.get(
        newWorkflowDocumentIds[i]
    );

    await insertDocument(
        client,
        id,
        metadata,
        selectedDocument.name,
        selectedDocument.id
    );
}











const workflowProgress =
    await getIntegrationWorkflowProgress(id);



if (!integration) {
    return res.status(404).send("Data integrasi tidak ditemukan.");
}
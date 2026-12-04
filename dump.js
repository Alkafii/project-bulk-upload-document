
router.get("/upload", checkAuth, async (req, res) => {
    try {
        const config = await getUploadConfig();

        const apiResult = await db.query(
            "SELECT id, api_name FROM api_name ORDER BY id ASC"
        );

        let rowsData = "";

        for (const item of apiResult.rows) {
            rowsData += `<option value="${escapeHTML(item.api_name)}">${escapeHTML(item.api_name)}</option>`;
        }

        // Ambil stage pertama yang aktif
        const stageResult = await db.query(
            `
            SELECT id, name, stage_order
            FROM workflow_stages
            WHERE is_active = TRUE
            ORDER BY stage_order ASC
            LIMIT 1
            `
        );

        if (stageResult.rows.length === 0) {
            throw new Error("Belum ada tahapan workflow yang aktif.");
        }

        const firstStage = stageResult.rows[0];

        // Ambil document type aktif dari stage pertama
        const documentResult = await db.query(
            `
            SELECT id, document_name, is_required
            FROM workflow_document_types
            WHERE stage_id = $1
              AND is_active = TRUE
            ORDER BY id ASC
            `,
            [firstStage.id]
        );

        if (documentResult.rows.length === 0) {
            throw new Error(
                "Belum ada jenis dokumen aktif pada stage pertama."
            );
        }

        return res.render("upload.ejs", {
            successMessage: req.flash("success")[0] || "",
            errorMessage: req.flash("error")[0] || "",
            maxMB: config.maxMB,
            maxFiles: config.maxFiles,
            maxTotalMB: config.maxTotalMB,
            allowedExtensions: config.allowedExtensions,
            allowedAccept: config.allowedAccept,
            allowedFormatLabel: config.allowedFormatLabel,
            uploadMessages: UPLOAD_MESSAGES,
            rowsData,
            firstStage,
            documentTypes: documentResult.rows
        });

    } catch (err) {
        console.error("GET /upload error:", err);

        return res.status(500).send(
            "Gagal mengambil konfigurasi upload."
        );
    }
});











<template id="documentListItemTemplate">
    <div class="file-row">
        <div class="row align-items-start no-gutters document-row-content">

            <div class="col-12 mb-2">
                <label
                    class="font-weight-bold mb-0 text-dark document-name-label"
                    data-document-label
                >
                    Document #1
                </label>
            </div>

            <div class="col-12 col-md">
                <select
                    class="form-control form-control-sm doc-name"
                    data-document-type
                    required
                >
                    <option value="">-- Select Document Type --</option>
                </select>

                <div
                    class="file-name pl-1 mt-1"
                    data-file-info
                ></div>
            </div>

            <div class="col-auto pl-md-4 mt-2 mt-md-0 delete-btn-wrapper">
                <button
                    type="button"
                    class="btn btn-sm btn-outline-danger remove-file"
                    data-remove-document
                >
                    Delete
                </button>
            </div>

        </div>
    </div>
</template>










data-document-types='<%= JSON.stringify(documentTypes) %>'










const documentTypes = JSON.parse(
    form.dataset.documentTypes
);









function render() {
    list.innerHTML = "";

    selected.forEach(function(item, index) {
        const row = documentTemplate.content.cloneNode(true);

        const label = row.querySelector("[data-document-label]");
        const typeSelect = row.querySelector("[data-document-type]");
        const fileInfo = row.querySelector("[data-file-info]");
        const removeButton = row.querySelector("[data-remove-document]");

        label.textContent = "Document #" + (index + 1);

        documentTypes.forEach(function(type) {
            const option = document.createElement("option");

            option.value = type.id;
            option.textContent = type.document_name;

            typeSelect.appendChild(option);
        });

        typeSelect.value = item.documentTypeId || "";

        typeSelect.addEventListener("change", function() {
            item.documentTypeId = this.value;
            checkDuplicates();
        });

        fileInfo.textContent =
            item.file.name + " · " + formatSize(item.file.size);

        removeButton.addEventListener("click", function() {
            selected.splice(index, 1);
            render();
        });

        list.appendChild(row);
    });

    count.textContent =
        selected.length + " file · " + formatSize(getTotalSize());

    checkDuplicates();
}












function checkDuplicates() {
    const allSelected = selected.every(function(item) {
        return item.documentTypeId;
    });

    btnPreview.disabled =
        selected.length === 0 ||
        !allSelected ||
        isUploading;
}











selected.push({
    file,
    documentTypeId: ""
});










.text(
    documentTypes.find(
        type => String(type.id) === String(item.documentTypeId)
    )?.document_name || "Jenis dokumen belum dipilih"
)











selected.forEach(function(item) {
    formData.append(
        "documents",
        item.file,
        item.file.name
    );

    formData.append(
        "documentTypeIds",
        item.documentTypeId
    );
});














async function insertDocument(
    client,
    integrationId,
    metadata,
    documentName,
    workflowDocumentId
) {
    await client.query(
        `
        INSERT INTO uploaded_documents (
            upload_document_id,
            workflow_document_id,
            document_name,
            original_filename,
            stored_filename,
            mime_type,
            file_size
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        `,
        [
            integrationId,
            workflowDocumentId,
            text(documentName, 255),
            metadata.original_filename,
            metadata.stored_filename,
            metadata.mime_type,
            metadata.file_size
        ]
    );
}













const documentTypeIds = ensureArray(
    req.body.documentTypeIds
).map(value => Number(value));











if (documentTypeIds.length !== files.length) {
    throw new Error(
        "Jumlah jenis dokumen tidak sesuai dengan jumlah file."
    );
}

for (const id of documentTypeIds) {
    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error("Jenis dokumen tidak valid.");
    }
}










// 3. Ambil document type dari snapshot stage pertama
const firstStageDocumentsResult = await client.query(
    `
    SELECT
        iwd.id AS workflow_document_id,
        iwd.workflow_document_type_id,
        iwd.document_name_snapshot
    FROM integration_workflow_documents iwd
    JOIN integration_workflow_stages iws
        ON iws.id = iwd.integration_workflow_stage_id
    WHERE iws.upload_document_id = $1
      AND iws.stage_order_snapshot = (
          SELECT MIN(stage_order_snapshot)
          FROM integration_workflow_stages
          WHERE upload_document_id = $1
      )
    `,
    [integrationId]
);

const workflowDocumentMap = new Map();

for (const item of firstStageDocumentsResult.rows) {
    workflowDocumentMap.set(
        Number(item.workflow_document_type_id),
        {
            id: item.workflow_document_id,
            name: item.document_name_snapshot
        }
    );
}

// 4. Pastikan semua pilihan user berasal dari stage pertama
for (const documentTypeId of documentTypeIds) {
    if (!workflowDocumentMap.has(documentTypeId)) {
        throw new Error(
            "Jenis dokumen tidak valid atau bukan bagian dari stage pertama."
        );
    }
}














for (let i = 0; i < files.length; i++) {
    const metadata = await writeUploadedFile(
        files[i],
        folderPath
    );

    const selectedDocument = workflowDocumentMap.get(
        documentTypeIds[i]
    );

    await insertDocument(
        client,
        integrationId,
        metadata,
        selectedDocument.name,
        selectedDocument.id
    );
}

















SELECT
    ud.id,
    ud.upload_document_id,
    ud.document_name,
    ud.original_filename,
    ud.workflow_document_id,
    iwd.document_name_snapshot,
    iws.stage_name_snapshot
FROM uploaded_documents ud
JOIN integration_workflow_documents iwd
    ON iwd.id = ud.workflow_document_id
JOIN integration_workflow_stages iws
    ON iws.id = iwd.integration_workflow_stage_id
WHERE ud.upload_document_id = ID_INTEGRASI_BARU
ORDER BY ud.id;




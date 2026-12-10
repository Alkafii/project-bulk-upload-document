const integration = await getIntegration(id, req);

if (!integration) {
    return res.status(404).send("Data integrasi tidak ditemukan.");
}

const workflowProgress =
    await getIntegrationWorkflowProgress(id);
    
    
    

const result = await db.query(
    `SELECT
        id,
        workflow_document_id,
        document_name,
        original_filename,
        mime_type,
        file_size,
        created_at
     FROM uploaded_documents
     WHERE upload_document_id = $1
     ORDER BY id ASC`,
    [id]
);






<div class="modal fade" id="<%= modalId %>" tabindex="-1" role="dialog" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered" role="document">
        <div class="modal-content border-0 shadow" style="border-radius: 12px;">

            <div class="modal-header">
                <h5 class="modal-title font-weight-bold">
                    <%= modalTitle %>
                </h5>

                <button type="button" class="close" data-dismiss="modal">
                    <span>&times;</span>
                </button>
            </div>

            <div class="modal-body">
                <p class="mb-0 text-muted">
                    <%= modalMessage %>
                </p>
            </div>

            <div class="modal-footer">
                <button type="button" class="btn btn-light" data-dismiss="modal">
                    Cancel
                </button>

                <form action="<%= formAction %>" method="POST" class="m-0">
                    <input type="hidden" name="_csrf" value="<%= csrfToken %>">

                    <button type="submit" class="btn <%= confirmClass %>">
                        <%= confirmLabel %>
                    </button>
                </form>
            </div>

        </div>
    </div>
</div>








<button
    type="button"
    class="btn btn-sm btn-outline-danger"
    data-toggle="modal"
    data-target="#confirmStage<%= stage.id %>"
>
    Deactivate
</button>








<% stages.forEach(stage => { %>

    <%- include('./partials/confirm_action.ejs', {
        modalId: `confirmStage${stage.id}`,
        modalTitle: stage.is_active
            ? 'Deactivate Workflow Stage'
            : 'Activate Workflow Stage',
        modalMessage: stage.is_active
            ? `Apakah Anda yakin ingin menonaktifkan tahapan ${stage.name}? Perubahan hanya berlaku untuk integrasi baru.`
            : `Apakah Anda yakin ingin mengaktifkan kembali tahapan ${stage.name}?`,
        formAction: `/workflow_stages/${stage.id}/toggle`,
        confirmLabel: stage.is_active ? 'Deactivate' : 'Activate',
        confirmClass: stage.is_active ? 'btn-danger' : 'btn-success',
        csrfToken
    }) %>

<% }) %>








router.post(
    `${PAGE_URL}/:id/delete`,
    checkAdmin,
    async (req, res) => {
        let client;

        try {
            const id = Number(req.params.id);

            if (!Number.isSafeInteger(id) || id <= 0) {
                throw new Error("ID jenis dokumen tidak valid.");
            }

            client = await db.connect();
            await client.query("BEGIN");

            const documentResult = await client.query(
                `SELECT id, document_name
                 FROM workflow_document_types
                 WHERE id = $1
                 FOR UPDATE`,
                [id]
            );

            const document = documentResult.rows[0];

            if (!document) {
                throw new Error("Jenis dokumen tidak ditemukan.");
            }

            const usageResult = await client.query(
                `SELECT COUNT(*)::int AS total
                 FROM integration_workflow_documents
                 WHERE workflow_document_type_id = $1`,
                [id]
            );

            if (usageResult.rows[0].total > 0) {
                throw new Error(
                    "Jenis dokumen tidak dapat dihapus karena sudah digunakan dalam konfigurasi integrasi. Silakan nonaktifkan jika tidak ingin digunakan untuk integrasi baru."
                );
            }

            await client.query(
                `DELETE FROM workflow_document_types
                 WHERE id = $1`,
                [id]
            );

            await client.query("COMMIT");

            req.flash(
                "success",
                "Jenis dokumen berhasil dihapus."
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error("DELETE document type error:", err);

            return flashError(
                req,
                res,
                err.message || "Gagal menghapus jenis dokumen.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);











router.post(
    `${PAGE_URL}/:id/delete`,
    checkAdmin,
    async (req, res) => {
        let client;

        try {
            const id = Number(req.params.id);

            if (!Number.isSafeInteger(id) || id <= 0) {
                throw new Error("ID tahapan tidak valid.");
            }

            client = await db.connect();
            await client.query("BEGIN");

            const stageResult = await client.query(
                `SELECT id, name, is_active
                 FROM workflow_stages
                 WHERE id = $1
                 FOR UPDATE`,
                [id]
            );

            const stage = stageResult.rows[0];

            if (!stage) {
                throw new Error("Tahapan workflow tidak ditemukan.");
            }

            const usageResult = await client.query(
                `SELECT COUNT(*)::int AS total
                 FROM integration_workflow_stages
                 WHERE workflow_stage_id = $1`,
                [id]
            );

            if (usageResult.rows[0].total > 0) {
                throw new Error(
                    "Tahapan tidak dapat dihapus karena sudah digunakan dalam integrasi. Silakan nonaktifkan jika tidak ingin digunakan untuk integrasi baru."
                );
            }

            const documentResult = await client.query(
                `SELECT COUNT(*)::int AS total
                 FROM workflow_document_types
                 WHERE stage_id = $1`,
                [id]
            );

            if (documentResult.rows[0].total > 0) {
                throw new Error(
                    "Tahapan masih memiliki jenis dokumen. Hapus atau pindahkan seluruh jenis dokumen terlebih dahulu."
                );
            }

            if (stage.is_active) {
                const activeResult = await client.query(
                    `SELECT COUNT(*)::int AS total
                     FROM workflow_stages
                     WHERE is_active = TRUE`
                );

                if (activeResult.rows[0].total <= 1) {
                    throw new Error(
                        "Minimal harus ada satu tahapan workflow yang aktif."
                    );
                }
            }

            await client.query(
                `DELETE FROM workflow_stages
                 WHERE id = $1`,
                [id]
            );

            const remainingResult = await client.query(
                `SELECT id
                 FROM workflow_stages
                 ORDER BY stage_order ASC`
            );

            const remainingIds = remainingResult.rows.map(
                item => Number(item.id)
            );

            await reorderStages(client, remainingIds);

            await client.query("COMMIT");

            req.flash(
                "success",
                "Tahapan workflow berhasil dihapus."
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error("DELETE workflow stage error:", err);

            return flashError(
                req,
                res,
                err.message || "Gagal menghapus tahapan workflow.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);










<button
    type="button"
    class="btn btn-sm btn-outline-danger"
    data-toggle="modal"
    data-target="#deleteStage<%= stage.id %>"
>
    Delete
</button>









<%- include('./partials/confirm_action.ejs', {
    modalId: `deleteStage${stage.id}`,
    modalTitle: 'Delete Workflow Stage',
    modalMessage: `Apakah Anda yakin ingin menghapus stage ${stage.name}? Tindakan ini tidak dapat dibatalkan.`,
    formAction: `/workflow_stages/${stage.id}/delete`,
    confirmLabel: 'Delete Stage',
    confirmClass: 'btn-danger',
    csrfToken
}) %>










let documentsHTML = "";

let documentNumber = 1;

if (workflowProgress.stages.length === 0) {
    documentsHTML = `
        <div class="text-center text-muted py-4">
            Belum ada tahapan workflow.
        </div>
    `;
} else {

    for (const stage of workflowProgress.stages) {

        let stageDocumentsHTML = "";

        for (const workflowDocument of stage.documents) {

            const uploadedFiles = documents.filter(
                file =>
                    String(file.workflow_document_id) ===
                    String(workflowDocument.id)
            );

            let fileHTML = "";

            if (uploadedFiles.length === 0) {

                fileHTML = `
                    <div class="text-muted small py-2">
                        Belum ada dokumen yang diunggah.
                    </div>
                `;

            } else {

                for (const doc of uploadedFiles) {

                    const fileSize = (
                        Number(doc.file_size) / (1024 * 1024)
                    ).toFixed(2);

                    fileHTML += `
                        <div class="doc-row main-doc-item mb-3">

                            <div class="d-flex align-items-start w-100">

                                <div class="font-weight-bold text-muted mr-3">
                                    ${documentNumber++}.
                                </div>

                                <div class="flex-fill">

                                    <div class="d-flex align-items-start w-100 mb-2">

                                        <div class="flex-fill">

                                            <div class="font-weight-bold document-name">
                                                ${escapeHTML(doc.original_filename)}
                                            </div>

                                            <div class="small text-muted">
                                                ${fileSize} MB
                                            </div>

                                        </div>

                                        <label class="text-danger small font-weight-bold ml-3 mb-0"
                                               style="cursor:pointer;">

                                            <input
                                                type="checkbox"
                                                name="deleteDocumentIds"
                                                value="${encodeURIComponent(doc.id)}"
                                                class="delete-doc mr-1"
                                            >

                                            Delete

                                        </label>

                                    </div>

                                    <a
                                        class="small font-weight-bold d-block mb-3"
                                        href="/view_file?documentId=${encodeURIComponent(doc.id)}"
                                        target="_blank"
                                    >
                                        View Document
                                    </a>

                                    <div class="w-100">

                                        <label class="small font-weight-bold mb-2 text-dark">
                                            Replace (optional)
                                        </label>

                                        <div class="custom-file">

                                            <input
                                                type="file"
                                                class="custom-file-input replacement-file"
                                                id="replace_${doc.id}"
                                                name="replacementFiles"
                                                data-id="${doc.id}"
                                                accept="${uploadConfig.allowedAccept}"
                                            >

                                            <label
                                                class="custom-file-label small text-muted"
                                                for="replace_${doc.id}"
                                            >
                                                Choose file or drag here...
                                            </label>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>
                    `;
                }
            }

            stageDocumentsHTML += `
                <div class="workflow-current-document mb-3">

                    <div class="d-flex align-items-center justify-content-between flex-wrap mb-2">

                        <div class="font-weight-bold">
                            ${escapeHTML(workflowDocument.name)}
                        </div>

                        <span class="small ${
                            workflowDocument.isComplete
                                ? "text-success"
                                : "text-muted"
                        }">
                            ${
                                workflowDocument.isComplete
                                    ? "Tersedia"
                                    : "Belum tersedia"
                            }
                        </span>

                    </div>

                    ${fileHTML}

                </div>
            `;
        }

        let stageStatus = "Belum Dimulai";
        let stageStatusClass = "secondary";

        if (stage.status === "COMPLETED") {
            stageStatus = "Selesai";
            stageStatusClass = "success";
        } else if (stage.status === "IN_PROGRESS") {
            stageStatus = "Tahapan Saat Ini";
            stageStatusClass = "primary";
        }

        documentsHTML += `
            <div class="workflow-current-stage mb-4">

                <div class="d-flex justify-content-between align-items-center flex-wrap mb-3">

                    <div>
                        <h6 class="font-weight-bold mb-1">
                            ${stage.order}. ${escapeHTML(stage.name)}
                        </h6>

                        <small class="text-muted">
                            ${stage.completedRequired} dari
                            ${stage.totalRequired} dokumen wajib
                        </small>
                    </div>

                    <span class="badge badge-${stageStatusClass} px-3 py-2">
                        ${stageStatus}
                    </span>

                </div>

                ${stageDocumentsHTML}

            </div>
        `;
    }
}






.workflow-current-stage {
    padding: 20px;
    border: 1px solid #e5eaf1;
    border-radius: 12px;
    background: #ffffff;
}

.workflow-current-stage:last-child {
    margin-bottom: 0 !important;
}

.workflow-current-document {
    padding: 14px 16px;
    border: 1px solid #edf0f5;
    border-radius: 9px;
    background: #f9fafc;
}

.workflow-current-document:last-child {
    margin-bottom: 0 !important;
}

.workflow-current-document .doc-row {
    padding: 12px;
    border-radius: 8px;
    background: #ffffff;
    border: 1px solid #edf0f5;
}
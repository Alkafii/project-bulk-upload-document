import express from "express";
import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";

import upload from "../middleware/upload.js";
import { getWIBTimestamp } from "../utils/dateTime.js";

import {
    getIntegrationWorkflowProgress
} from "../services/workflowService.js";

import {
    STORAGE_ROOT,
    checkAuth,
    text,
    ensureArray,
    cleanupTemporaryFiles,
    validateFileSignatures,
    writeUploadedFile,
    insertDocument,
    escapeHTML,
    getIntegration,
    flashError,
    getUploadConfig,
    UPLOAD_MESSAGES,
    getUploadMessage
} from "./shared.js";

const router = express.Router();

router.get("/update_data", checkAuth, async (req, res) => {
  try {
    const id = Number(req.query.id);
    const uploadConfig = await getUploadConfig();

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).send("ID integrasi tidak valid.");
    }

    const integration = await getIntegration(id, req);

    if (!integration) {
        return res.status(404).send(
            "Data integrasi tidak ditemukan."
        );
    }

    const workflowProgress =
        await getIntegrationWorkflowProgress(id);

    const activeStage = workflowProgress
        ? workflowProgress.activeStage
        : null;

    const workflowDocumentTypes = activeStage
        ? activeStage.documents.map(document => ({
            id: document.id,
            name: document.name,
            isRequired: document.isRequired
        }))
        : [];

    const result = await db.query(
      `SELECT
        id,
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

    const documents = result.rows;

    const dataDb = (await db.query("SELECT api_name FROM api_name ORDER BY id ASC;")).rows;

    let rowsData = "";

    if (dataDb.length === 0) {
        rowsData = `<option value="" disabled selected>No API names available</option>`;
    } else {
        for (let i = 0; i < dataDb.length; i++) {
            const currentApiName = dataDb[i].api_name;
            const isSelected = integration.api_name === currentApiName ? 'selected' : '';

            rowsData += `<option value="${escapeHTML(currentApiName)}" ${isSelected}>${escapeHTML(currentApiName)}</option>`;
        }
    }

    let documentsHTML = "";

    if (documents.length === 0 && !workflowProgress) {

        documentsHTML = `
            <div class="text-center text-muted py-5">
                <i class="fas fa-folder-open mb-3"
                style="font-size: 30px;"></i>

                <p class="mb-0">
                    No documents have been uploaded yet.
                </p>
            </div>
        `;

    } else {
        const assignedFileIds = new Set();

        let documentNumber = 0;

        if (workflowProgress) {
            for (const stage of workflowProgress.stages) {

                // Reset document numbering for each workflow stage.
                documentNumber = 0;

                let stageHTML = "";
                let stageFileCount = 0;

                for (const workflowDocument of stage.documents) {

                    const files = workflowDocument.files || [];

                    let documentHTML = "";

                    if (files.length === 0) {
                        documentHTML = `
                            <div class="workflow-current-document-empty">
                                <i class="far fa-file"></i>
                                <span>No file uploaded yet</span>
                            </div>
                        `;
                    }

                    for (const file of files) {

                        assignedFileIds.add(String(file.id));

                        documentNumber++;

                        const fileSize = (
                            Number(file.file_size) /
                            (1024 * 1024)
                        ).toFixed(2);

                        documentHTML += `
                            <div class="doc-row main-doc-item workflow-current-file">

                                <div class="workflow-current-file-content">

                                    <div class="workflow-current-file-number">
                                        ${documentNumber}.
                                    </div>

                                    <div class="workflow-current-file-information">

                                        <div class="workflow-current-file-heading">

                                            <div class="flex-fill">

                                                <div class="document-name">
                                                    ${escapeHTML(workflowDocument.name)}
                                                </div>

                                                <div class="workflow-current-file-name">
                                                    ${escapeHTML(file.original_filename)}
                                                    · ${fileSize} MB
                                                </div>

                                            </div>

                                            <label class="workflow-delete-label">

                                                <input
                                                    type="checkbox"
                                                    name="deleteDocumentIds"
                                                    value="${encodeURIComponent(file.id)}"
                                                    class="delete-doc"
                                                >

                                                Delete

                                            </label>

                                        </div>


                                        <div class="workflow-current-file-actions">

                                            <a
                                                href="/view_file?documentId=${encodeURIComponent(file.id)}"
                                                target="_blank"
                                                class="workflow-current-view"
                                            >
                                                <i class="fas fa-eye mr-1"></i>
                                                View
                                            </a>

                                        </div>


                                        <div class="workflow-replacement">

                                            <label>
                                                Replace Document
                                                <span>(Optional)</span>
                                            </label>

                                            <div class="custom-file">

                                                <input
                                                    type="file"
                                                    class="custom-file-input replacement-file"
                                                    id="replace_${file.id}"
                                                    name="replacementFiles"
                                                    data-id="${file.id}"
                                                    accept="${uploadConfig.allowedAccept}"
                                                >

                                                <label
                                                    class="custom-file-label"
                                                    for="replace_${file.id}"
                                                >
                                                    Choose replacement file...
                                                </label>

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            </div>
                        `;
                    }

                    stageFileCount += files.length;

                    stageHTML += `
                        <div class="workflow-current-document-group">

                            <div class="workflow-current-document-heading">

                                <div>
                                    <strong>
                                        ${escapeHTML(workflowDocument.name)}
                                    </strong>

                                    <small>
                                        ${workflowDocument.isRequired
                                            ? "Required Document"
                                            : "Optional Document"}
                                    </small>
                                </div>

                                <span>
                                    ${files.length} file
                                </span>

                            </div>

                            <div class="workflow-current-document-files">
                                ${documentHTML}
                            </div>

                        </div>
                    `;
                }

                if (stage.documents.length === 0) {
                    stageHTML = `
                        <div class="text-center text-muted py-4">
                            <i class="fas fa-folder-open mb-2"></i>
                            <p class="mb-0">
                                No document types are configured for this stage.
                            </p>
                        </div>
                    `;
                }

                const lastStage = workflowProgress.stages[
                    workflowProgress.stages.length - 1
                ];

                const shouldOpenStage =
                    stage.status === "IN_PROGRESS" ||
                    (
                        workflowProgress.isCompleted &&
                        String(stage.id) === String(lastStage.id)
                    );

                let stageStatusLabel = "Not Started";
                let stageStatusClass = "is-pending";

                if (stage.status === "COMPLETED") {
                    stageStatusLabel = "Completed";
                    stageStatusClass = "is-completed";
                } else if (stage.status === "IN_PROGRESS") {
                    stageStatusLabel = "In Progress";
                    stageStatusClass = "is-active";
                }

                documentsHTML += `
                    <details
                        class="ud-stage-accordion ${stageStatusClass}"
                        ${shouldOpenStage ? "open" : ""}
                    >

                        <summary class="ud-stage-summary">

                            <div class="ud-stage-number">
                                ${
                                    stage.status === "COMPLETED"
                                        ? "✓"
                                        : String(stage.order).padStart(2, "0")
                                }
                            </div>

                            <div class="ud-stage-information">

                                <strong>
                                    ${escapeHTML(stage.name)}
                                </strong>

                                <small>
                                    ${stageFileCount} files saved
                                    · ${stage.uploadedDocuments} of ${stage.totalDocuments} document types complete
                                </small>

                            </div>

                            <div class="ud-stage-meta">

                                <span class="ud-stage-status ${stageStatusClass}">
                                    ${stageStatusLabel}
                                </span>

                            </div>

                            <span class="ud-stage-chevron"></span>

                        </summary>

                        <div class="ud-stage-content">

                            ${stageHTML}

                        </div>

                    </details>
                `;
            }
        }

        const unassignedDocuments = workflowProgress
            ? documents.filter(
                doc => !assignedFileIds.has(String(doc.id))
            )
            : documents;

        if (unassignedDocuments.length > 0) {

            let legacyHTML = "";

            for (const doc of unassignedDocuments) {

                documentNumber++;

                const fileSize = (
                    Number(doc.file_size) /
                    (1024 * 1024)
                ).toFixed(2);

                legacyHTML += `
                    <div class="doc-row main-doc-item workflow-current-file">

                        <div class="workflow-current-file-content">

                            <div class="workflow-current-file-number">
                                ${documentNumber}.
                            </div>

                            <div class="workflow-current-file-information">

                                <div class="workflow-current-file-heading">

                                    <div class="flex-fill">

                                        <div class="document-name">
                                            ${escapeHTML(doc.document_name)}
                                        </div>

                                        <div class="workflow-current-file-name">
                                            ${escapeHTML(doc.original_filename)}
                                            · ${fileSize} MB
                                        </div>

                                    </div>

                                    <label class="workflow-delete-label">

                                        <input
                                            type="checkbox"
                                            name="deleteDocumentIds"
                                            value="${encodeURIComponent(doc.id)}"
                                            class="delete-doc"
                                        >

                                        Delete

                                    </label>

                                </div>

                                <div class="workflow-current-file-actions">

                                    <a
                                        href="/view_file?documentId=${encodeURIComponent(doc.id)}"
                                        target="_blank"
                                        class="workflow-current-view"
                                    >
                                        <i class="fas fa-eye mr-1"></i>
                                        View Document
                                    </a>

                                </div>

                                <div class="workflow-replacement">

                                    <label>
                                        Replace Document
                                        <span>(Optional)</span>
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
                                            class="custom-file-label"
                                            for="replace_${doc.id}"
                                        >
                                            Choose replacement file...
                                        </label>

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>
                `;
            }

            documentsHTML += `
                <details class="ud-stage-accordion ud-legacy-accordion" open>

                    <summary class="ud-stage-summary">

                        <div class="ud-stage-number">
                            <i class="fas fa-folder"></i>
                        </div>

                        <div class="ud-stage-information">

                            <strong>
                                ${workflowProgress
                                    ? "Other Documents" : "Document List"}
                            </strong>

                            <small>
                                ${workflowProgress
                                    ? `${unassignedDocuments.length} ${unassignedDocuments.length === 1 ? 'document' : 'documents'} not yet linked to the workflow`
                                    : `${unassignedDocuments.length} ${unassignedDocuments.length === 1 ? 'document' : 'documents'} saved`}
                            </small>


                        </div>

                        <div class="ud-stage-meta">
                            <span class="ud-stage-status is-pending">
                                Other documents
                            </span>
                        </div>

                        <span class="ud-stage-chevron"></span>

                    </summary>

                    <div class="ud-stage-content">

                        ${legacyHTML}

                    </div>

                </details>
            `;
        }

    }

    const successMessage = req.flash("success")[0] || "";
    const errorMessage = req.flash("error")[0] || "";

    return res.render("update_data.ejs", {
        integration,

        workflowProgress,
        activeStage,
        workflowDocumentTypes,

        documentsHTML,
        rowsData,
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
  } catch (err) {
    console.error("GET /update_data error:", err);
    return res.status(500).send("Gagal membuka halaman edit.");
  }
});


router.post("/update_data",checkAuth,upload.fields([
        { name: "newDocuments" },
        { name: "replacementFiles" }
    ]),
    async (req, res) => {
        const id = Number(req.query.id);
        const redirectUrl = `/update_data?id=${encodeURIComponent(id)}`;

        let client;
        let folderPath;

        let transactionStarted = false;

        const filesWritten = [];
        const filesToDelete = [];

        let deletedCount = 0;

        try {
                        if (!Number.isSafeInteger(id) || id <= 0) {
                return res.status(400).send(
                    "ID integrasi tidak valid."
                );
            }

            const integration = await getIntegration(id, req);

            if (!integration) {
                return res.status(404).send(
                    "Data integrasi tidak ditemukan."
                );
            }

            const newFiles = req.files?.newDocuments || [];
            const replacementFiles = req.files?.replacementFiles || [];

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

            const replacementIds = ensureArray(
                req.body.replacementDocumentIds
            ).map(value => Number(value));

            if (
                replacementIds.length !== replacementFiles.length ||
                replacementIds.some(value =>
                    !Number.isSafeInteger(value) || value <= 0
                ) ||
                new Set(replacementIds).size !== replacementIds.length
            ) {
                throw new Error(
                    "Data dokumen pengganti tidak valid."
                );
            }

            if (replacementIds.some(value => deleteIds.includes(value))) {
                throw new Error(
                    "Dokumen yang sama tidak bisa dihapus dan diganti sekaligus."
                );
            }

            const totalFiles = [
                ...newFiles,
                ...replacementFiles
            ];

            const config = req.uploadConfig;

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

            if (totalFiles.length > config.maxFiles) {
                throw new Error(
                    getUploadMessage("maxFilesExceeded", {
                        maxFiles: config.maxFiles
                    })
                );
            }

            const totalFileSize = totalFiles.reduce(
                (sum, file) => sum + file.size,
                0
            );

            if (totalFileSize > config.maxTotalSize) {
                throw new Error(
                    getUploadMessage("totalSizeExceeded", {
                        maxTotalMB: config.maxTotalMB
                    })
                );
            }

            for (const file of totalFiles) {
                if (file.size > config.maxFileSize) {
                    throw new Error(
                        getUploadMessage("fileTooLarge", {
                            maxMB: config.maxMB
                        })
                    );
                }
            }

            await validateFileSignatures(totalFiles);

            const institution = text(
                req.body.institutionName,
                256
            );

            const apiName = text(
                req.body.integrationType,
                150
            );

            if (!institution || !apiName) {
                throw new Error(
                    "Nama mitra dan API Name wajib diisi."
                );
            }

            const apiNameResult = await db.query(
                `SELECT id
                 FROM api_name
                 WHERE api_name = $1
                 LIMIT 1`,
                [apiName]
            );

            if (apiNameResult.rows.length === 0) {
                throw new Error(
                    "API Name tidak terdaftar. Silakan pilih API Name yang tersedia."
                );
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

            folderPath = path.resolve(
                STORAGE_ROOT,
                integration.folder_name
            );

            const relativeFolder = path.relative(
                STORAGE_ROOT,
                folderPath
            );

            if (
                !relativeFolder ||
                relativeFolder.startsWith("..") ||
                path.isAbsolute(relativeFolder)
            ) {
                throw new Error(
                    "Lokasi penyimpanan dokumen tidak valid."
                );
            }

            await fs.mkdir(folderPath, {
                recursive: true
            });

            client = await db.connect();

            await client.query("BEGIN");

            transactionStarted = true;

            await client.query(
                `
                UPDATE upload_document
                SET
                    name = $1,
                    api_name = $2,
                    updated_at = $3
                WHERE id = $4
                `,
                [
                    institution,
                    apiName,
                    getWIBTimestamp(),
                    id
                ]
            );

            if (deleteIds.length > 0) {
                const deleted = await client.query(
                    `
                    DELETE FROM uploaded_documents
                    WHERE upload_document_id = $1
                      AND id = ANY($2::int[])
                    RETURNING stored_filename, workflow_document_id
                    `,
                    [
                        id,
                        deleteIds
                    ]
                );

                if (deleted.rows.length !== deleteIds.length) {
                    throw new Error(
                        "Sebagian dokumen yang akan dihapus tidak ditemukan."
                    );
                }

                deletedCount = deleted.rows.length;

                filesToDelete.push(
                    ...deleted.rows.map(
                        row => row.stored_filename
                    )
                );

                const customWorkflowDocumentIds = [
                    ...new Set(
                        deleted.rows
                            .map(row => row.workflow_document_id)
                            .filter(Boolean)
                            .map(String)
                    )
                ];

                if (customWorkflowDocumentIds.length > 0) {
                    await client.query(
                        `
                        DELETE FROM integration_workflow_documents
                        WHERE id = ANY($1::bigint[])
                          AND workflow_document_type_id IS NULL
                          AND NOT EXISTS (
                              SELECT 1
                              FROM uploaded_documents ud
                              WHERE ud.workflow_document_id = integration_workflow_documents.id
                          )
                        `,
                        [customWorkflowDocumentIds]
                    );
                }
            }

            for (let i = 0; i < replacementFiles.length; i++) {
                const docId = replacementIds[i];

                const old = await client.query(
                    `
                    SELECT stored_filename
                    FROM uploaded_documents
                    WHERE id = $1
                      AND upload_document_id = $2
                    FOR UPDATE
                    `,
                    [
                        docId,
                        id
                    ]
                );

                if (!old.rows[0]) {
                    throw new Error(
                        "Dokumen yang akan diganti tidak ditemukan."
                    );
                }

                const metadata = await writeUploadedFile(
                    replacementFiles[i],
                    folderPath
                );

                filesWritten.push(metadata.stored_filename);

                await client.query(
                    `
                    UPDATE uploaded_documents
                    SET
                        original_filename = $1,
                        stored_filename = $2,
                        mime_type = $3,
                        file_size = $4,
                        created_at = $5
                    WHERE id = $6
                      AND upload_document_id = $7
                    `,
                    [
                        metadata.original_filename,
                        metadata.stored_filename,
                        metadata.mime_type,
                        metadata.file_size,
                        getWIBTimestamp(),
                        docId,
                        id
                    ]
                );

                filesToDelete.push(
                    old.rows[0].stored_filename
                );
            }

            for (let i = 0; i < newFiles.length; i++) {
                const metadata = await writeUploadedFile(
                    newFiles[i],
                    folderPath
                );

                filesWritten.push(metadata.stored_filename);

                const selectedDocument =
                    selectedDocuments[i];

                await insertDocument(
                    client,
                    id,
                    metadata,
                    selectedDocument.name,
                    selectedDocument.id
                );
            }

            await client.query("COMMIT");

            transactionStarted = false;

            for (const filename of filesToDelete) {
                if (
                    !filename ||
                    path.basename(filename) !== filename
                ) {
                    console.error(
                        "Nama file lama tidak valid:",
                        filename
                    );

                    continue;
                }

                await fs.unlink(
                    path.join(folderPath, filename)
                ).catch(err => {
                    if (err.code !== "ENOENT") {
                        console.error(
                            "Gagal membersihkan file lama:",
                            err
                        );
                    }
                });
            }

            let successMessage =
                "Perubahan dokumen berhasil disimpan.";

            if (deletedCount > 0 && newFiles.length === 0) {
                successMessage =
                    `${deletedCount} dokumen berhasil dihapus.`;
            } else if (
                deletedCount > 0 &&
                newFiles.length > 0
            ) {
                successMessage =
                    `${deletedCount} dokumen berhasil dihapus dan ${newFiles.length} dokumen baru berhasil diunggah.`;
            } else if (newFiles.length > 0) {
                successMessage =
                    `${newFiles.length} dokumen baru berhasil diunggah.`;
            } else if (replacementFiles.length > 0) {
                successMessage =
                    `${replacementFiles.length} dokumen berhasil diganti.`;
            }

            req.flash("success", successMessage);

            return req.session.save(function (err) {
                if (err) {
                    console.error(
                        "Gagal menyimpan session:",
                        err
                    );

                    return res.status(500).json({
                        success: false,
                        message:
                            "Perubahan berhasil disimpan, tetapi notifikasi gagal disimpan."
                    });
                }

                return res.status(200).json({
                    success: true,
                    redirectUrl: `/read_data?id=${id}`
                });
            });

        } catch (err) {
            console.error(
                "POST /update_data error:",
                err
            );

            let rollbackSucceeded = false;

            if (client && transactionStarted) {
                try {
                    await client.query("ROLLBACK");

                    transactionStarted = false;
                    rollbackSucceeded = true;

                } catch (rollbackError) {
                    console.error(
                        "Gagal melakukan rollback:",
                        rollbackError
                    );
                }
            }

            if (rollbackSucceeded && folderPath) {
                for (const filename of filesWritten) {
                    try {
                        await fs.unlink(
                            path.join(folderPath, filename)
                        );

                    } catch (cleanupError) {
                        if (cleanupError.code !== "ENOENT") {
                            console.error(
                                "Gagal membersihkan file baru:",
                                cleanupError
                            );
                        }
                    }
                }
            }

            const errorMessage =
                err.message ||
                "Gagal memperbarui dokumen.";

            if (
                req.get("X-Requested-With") ===
                "XMLHttpRequest"
            ) {
                return res.status(400).json({
                    success: false,
                    message: errorMessage
                });
            }

            return flashError(
                req,
                res,
                errorMessage,
                redirectUrl
            );

        } finally {
            await cleanupTemporaryFiles([
                ...(req.files?.newDocuments || []),
                ...(req.files?.replacementFiles || [])
            ]);

            client?.release();
        }
    }
);

export default router;

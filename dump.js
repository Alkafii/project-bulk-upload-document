
const summaryResult = await db.query(
    `
    SELECT
        COUNT(*)::int AS total_documents,
        COALESCE(SUM(file_size), 0)::bigint AS total_file_size
    FROM uploaded_documents
    WHERE upload_document_id = $1
    `,
    [id]
);

const totalDocuments = Number(
    summaryResult.rows[0].total_documents
);

const totalSize = (
    Number(summaryResult.rows[0].total_file_size) /
    (1024 * 1024)
).toFixed(2);

// Ambil dokumen lama yang belum memiliki relasi
// dengan snapshot jenis dokumen workflow.
const unassignedResult = await db.query(
    `
    SELECT
        id,
        document_name,
        original_filename,
        file_size
    FROM uploaded_documents
    WHERE upload_document_id = $1
      AND workflow_document_id IS NULL
    ORDER BY id ASC
    `,
    [id]
);

let unassignedDocumentsHTML = "";

if (unassignedResult.rows.length > 0) {
    unassignedDocumentsHTML = `
        <div class="workflow-unassigned-section">
            <div class="workflow-unassigned-heading">
                <div>
                    <strong>Dokumen Lainnya</strong>
                    <p>
                        Dokumen yang belum terhubung dengan
                        jenis dokumen pada workflow.
                    </p>
                </div>

                <span>
                    ${unassignedResult.rows.length} file
                </span>
            </div>
    `;

    for (const doc of unassignedResult.rows) {
        const fileSize = (
            Number(doc.file_size) /
            (1024 * 1024)
        ).toFixed(2);

        unassignedDocumentsHTML += `
            <div class="workflow-file-item">
                <div class="workflow-file-icon">
                    <i class="fas fa-file-alt"></i>
                </div>

                <div class="workflow-file-information">
                    <strong>
                        ${escapeHTML(doc.document_name)}
                    </strong>

                    <small>
                        ${escapeHTML(doc.original_filename)}
                        · ${fileSize} MB
                    </small>
                </div>

                <a
                    href="/view_file?documentId=${encodeURIComponent(doc.id)}"
                    target="_blank"
                    class="workflow-file-view"
                >
                    View
                </a>
            </div>
        `;
    }

    unassignedDocumentsHTML += `</div>`;
}









return res.render("read_data.ejs", {
    integration,
    workflowProgress,
    totalDocuments,
    totalSize,
    unassignedDocumentsHTML,

    successMessage: req.flash("success")[0] || "",
    errorMessage: req.flash("error")[0] || ""
});








<!-- INTEGRATION WORKFLOW -->
<div class="card border-0 shadow-sm mb-4 workflow-overview-card">

    <!-- HEADER -->
    <div class="card-header bg-white border-0 px-4 pt-4">

        <div class="d-flex justify-content-between align-items-start flex-wrap">

            <div>
                <h5 class="workflow-heading mb-1">
                    Integration Workflow
                </h5>

                <p class="workflow-description mb-0">
                    Progress dan kelengkapan dokumen setiap tahapan integrasi.
                </p>
            </div>

            <% if (workflowProgress.isCompleted) { %>

                <span class="workflow-status completed">
                    <i class="fas fa-check-circle mr-1"></i>
                    Completed
                </span>

            <% } else { %>

                <span class="workflow-status in-progress">
                    <i class="fas fa-clock mr-1"></i>
                    In Progress
                </span>

            <% } %>

        </div>

    </div>


    <div class="card-body p-4">

        <!-- OVERALL PROGRESS -->
        <div class="workflow-overview-progress">

            <div class="d-flex justify-content-between align-items-end mb-2">

                <div>
                    <div class="workflow-progress-label">
                        Overall Progress
                    </div>

                    <div class="workflow-progress-count">
                        <strong>
                            <%= workflowProgress.completedRequired %>
                        </strong>
                        dari
                        <%= workflowProgress.totalRequired %>
                        dokumen wajib terpenuhi
                    </div>
                </div>

                <div class="workflow-progress-percentage">
                    <%= workflowProgress.overallPercent %>%
                </div>

            </div>

            <div class="progress workflow-progress-track">

                <div
                    class="progress-bar"
                    role="progressbar"
                    style="width: <%= workflowProgress.overallPercent %>%"
                    aria-valuenow="<%= workflowProgress.overallPercent %>"
                    aria-valuemin="0"
                    aria-valuemax="100"
                ></div>

            </div>

        </div>


        <!-- ACTIVE STAGE INFORMATION -->
        <% if (workflowProgress.activeStage) { %>

            <div class="workflow-current-banner">

                <div class="workflow-current-icon">
                    <i class="fas fa-flag"></i>
                </div>

                <div>
                    <small>TAHAPAN SAAT INI</small>

                    <strong>
                        <%= workflowProgress.activeStage.name %>
                    </strong>
                </div>

            </div>

        <% } else { %>

            <div class="workflow-finished-banner">

                <i class="fas fa-check-circle"></i>

                <div>
                    <strong>Seluruh tahapan telah selesai</strong>

                    <small>
                        Semua dokumen wajib telah terpenuhi.
                    </small>
                </div>

            </div>

        <% } %>


        <!-- WORKFLOW STEPS -->
        <div class="workflow-step-list">

            <% workflowProgress.stages.forEach((stage, index) => { %>

                <div class="workflow-step
                    <%= stage.status === 'COMPLETED'
                        ? 'is-completed'
                        : stage.status === 'IN_PROGRESS'
                            ? 'is-active'
                            : 'is-pending' %>
                ">

                    <!-- STEP INDICATOR -->
                    <div class="workflow-step-indicator">

                        <div class="workflow-step-circle">

                            <% if (stage.status === 'COMPLETED') { %>

                                <i class="fas fa-check"></i>

                            <% } else { %>

                                <%= index + 1 %>

                            <% } %>

                        </div>

                        <% if (index !== workflowProgress.stages.length - 1) { %>

                            <div class="workflow-step-line"></div>

                        <% } %>

                    </div>


                    <!-- STEP CONTENT -->
                    <div class="workflow-step-content">

                        <div class="workflow-step-heading">

                            <div class="workflow-step-title-group">

                                <div class="workflow-step-title">
                                    <%= stage.name %>
                                </div>

                                <div class="workflow-step-subtitle">
                                    <%= stage.completedRequired %>
                                    dari
                                    <%= stage.totalRequired %>
                                    dokumen wajib terpenuhi
                                </div>

                            </div>


                            <div class="workflow-step-status">

                                <% if (stage.status === 'COMPLETED') { %>

                                    <span class="workflow-status completed">
                                        Completed
                                    </span>

                                <% } else if (stage.status === 'IN_PROGRESS') { %>

                                    <span class="workflow-status in-progress">
                                        In Progress
                                    </span>

                                <% } else { %>

                                    <span class="workflow-status pending">
                                        Pending
                                    </span>

                                <% } %>

                            </div>

                        </div>


                        <!-- DOCUMENT CHECKLIST -->
                        <div class="workflow-step-documents">

                            <% if (stage.documents.length === 0) { %>

                                <div class="workflow-empty">
                                    Belum ada jenis dokumen pada tahapan ini.
                                </div>

                            <% } else { %>

                                <% stage.documents.forEach((document) => { %>

                                    <div class="workflow-checklist-item">

                                        <div class="workflow-checklist-main">

                                            <div class="workflow-checklist-icon
                                                <%= document.isComplete
                                                    ? 'is-complete'
                                                    : 'is-missing' %>
                                            ">

                                                <% if (document.isComplete) { %>
                                                    <i class="fas fa-check"></i>
                                                <% } else { %>
                                                    <i class="fas fa-file-alt"></i>
                                                <% } %>

                                            </div>

                                            <div class="workflow-checklist-information">

                                                <strong>
                                                    <%= document.name %>
                                                </strong>

                                                <small>
                                                    <% if (document.isRequired) { %>
                                                        Dokumen wajib
                                                    <% } else { %>
                                                        Dokumen opsional
                                                    <% } %>
                                                </small>

                                            </div>

                                        </div>


                                        <div class="workflow-checklist-result">

                                            <% if (document.isComplete) { %>

                                                <span class="document-complete-label">
                                                    <i class="fas fa-check-circle mr-1"></i>
                                                    <%= document.uploadedFileCount %>
                                                    file tersedia
                                                </span>

                                            <% } else { %>

                                                <span class="document-missing-label">
                                                    Belum diunggah
                                                </span>

                                            <% } %>

                                        </div>


                                        <!-- UPLOADED FILES -->
                                        <% if (document.files.length > 0) { %>

                                            <div class="workflow-checklist-files">

                                                <% document.files.forEach((file) => { %>

                                                    <div class="workflow-file-item">

                                                        <div class="workflow-file-icon">
                                                            <i class="fas fa-file-alt"></i>
                                                        </div>

                                                        <div class="workflow-file-information">

                                                            <strong>
                                                                <%= file.original_filename %>
                                                            </strong>

                                                            <small>
                                                                <%= (
                                                                    Number(file.file_size) /
                                                                    (1024 * 1024)
                                                                ).toFixed(2) %> MB
                                                            </small>

                                                        </div>

                                                        <a
                                                            href="/view_file?documentId=<%= file.id %>"
                                                            target="_blank"
                                                            class="workflow-file-view"
                                                        >
                                                            <i class="fas fa-eye mr-1"></i>
                                                            View
                                                        </a>

                                                    </div>

                                                <% }) %>

                                            </div>

                                        <% } %>

                                    </div>

                                <% }) %>

                            <% } %>

                        </div>

                    </div>

                </div>

            <% }) %>

        </div>


        <!-- LEGACY / UNASSIGNED DOCUMENTS -->
        <% if (unassignedDocumentsHTML) { %>

            <%- unassignedDocumentsHTML %>

        <% } %>

    </div>

</div>










/* =========================================
   INTEGRATION WORKFLOW - REDESIGN
========================================= */

.workflow-overview-card {
    border-radius: 13px !important;
    overflow: hidden;
}

.workflow-overview-progress {
    padding: 20px;
    border: 1px solid #e6edf5;
    border-radius: 11px;
    background: #fbfdff;
}

.workflow-progress-label {
    margin-bottom: 5px;
    color: #334155;
    font-size: 13px;
    font-weight: 700;
}

.workflow-progress-count {
    color: #64748b;
    font-size: 12px;
}

.workflow-progress-count strong {
    color: #1769c2;
}

.workflow-progress-percentage {
    color: #1769c2;
    font-size: 27px;
    font-weight: 800;
    line-height: 1;
}

.workflow-progress-track {
    height: 10px;
    overflow: hidden;
    border-radius: 20px;
    background: #e8eef6;
}

.workflow-progress-track .progress-bar {
    border-radius: 20px;
    background: linear-gradient(90deg, #087bfa, #43a0ff);
    transition: width 0.3s ease;
}

/* Current stage */

.workflow-current-banner,
.workflow-finished-banner {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 17px;
    padding: 14px 16px;
    border: 1px solid #cfe2ff;
    border-radius: 10px;
    background: #f0f6ff;
}

.workflow-current-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    border-radius: 9px;
    background: #dbeafe;
    color: #1769c2;
}

.workflow-current-banner small {
    display: block;
    margin-bottom: 3px;
    color: #64748b;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.7px;
}

.workflow-current-banner strong {
    display: block;
    color: #174d85;
    font-size: 13px;
}

.workflow-finished-banner {
    border-color: #ccebd8;
    background: #f0faf4;
    color: #15803d;
}

.workflow-finished-banner > i {
    font-size: 21px;
}

.workflow-finished-banner strong,
.workflow-finished-banner small {
    display: block;
}

.workflow-finished-banner strong {
    font-size: 13px;
}

.workflow-finished-banner small {
    margin-top: 3px;
    color: #64748b;
    font-size: 11px;
}

/* Stepper */

.workflow-step-list {
    margin-top: 27px;
}

.workflow-step {
    display: grid;
    grid-template-columns: 38px minmax(0, 1fr);
    column-gap: 14px;
}

.workflow-step-indicator {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.workflow-step-circle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    border: 2px solid #dbe3ed;
    border-radius: 50%;
    background: #f1f5f9;
    color: #94a3b8;
    font-size: 12px;
    font-weight: 800;
    z-index: 1;
}

.workflow-step.is-completed .workflow-step-circle {
    border-color: #16a34a;
    background: #16a34a;
    color: #fff;
}

.workflow-step.is-active .workflow-step-circle {
    border: 3px solid #087bfa;
    background: #eaf3ff;
    color: #087bfa;
    box-shadow: 0 0 0 5px rgba(8, 123, 250, 0.10);
}

.workflow-step-line {
    width: 2px;
    min-height: 25px;
    flex: 1;
    background: #e2e8f0;
}

.workflow-step.is-completed .workflow-step-line {
    background: #86d5a5;
}

.workflow-step-content {
    min-width: 0;
    padding: 5px 0 28px;
}

.workflow-step:last-child .workflow-step-content {
    padding-bottom: 0;
}

.workflow-step-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 13px;
}

.workflow-step-title-group {
    min-width: 0;
}

.workflow-step-title {
    color: #334155;
    font-size: 14px;
    font-weight: 750;
}

.workflow-step.is-active .workflow-step-title {
    color: #075db8;
}

.workflow-step-subtitle {
    margin-top: 4px;
    color: #94a3b8;
    font-size: 11px;
}

.workflow-step.is-active .workflow-step-subtitle {
    color: #64748b;
}

/* Checklist */

.workflow-step-documents {
    padding: 5px 15px;
    border: 1px solid #e8edf4;
    border-radius: 10px;
    background: #fbfcfe;
}

.workflow-step.is-active .workflow-step-documents {
    border-color: #cfe2ff;
    background: #f7faff;
}

.workflow-checklist-item {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    padding: 13px 0;
    border-bottom: 1px solid #edf1f6;
}

.workflow-checklist-item:last-child {
    border-bottom: 0;
}

.workflow-checklist-main {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 180px;
    gap: 10px;
}

.workflow-checklist-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 31px;
    height: 31px;
    flex-shrink: 0;
    border-radius: 8px;
    font-size: 12px;
}

.workflow-checklist-icon.is-complete {
    background: #dcfce7;
    color: #15803d;
}

.workflow-checklist-icon.is-missing {
    background: #eef2f7;
    color: #94a3b8;
}

.workflow-checklist-information {
    min-width: 0;
}

.workflow-checklist-information strong,
.workflow-checklist-information small {
    display: block;
}

.workflow-checklist-information strong {
    color: #334155;
    font-size: 12px;
    overflow-wrap: anywhere;
}

.workflow-checklist-information small {
    margin-top: 3px;
    color: #94a3b8;
    font-size: 10px;
}

.workflow-checklist-result {
    font-size: 10px;
    font-weight: 650;
}

.document-complete-label {
    color: #15803d;
}

.document-missing-label {
    color: #94a3b8;
}

/* Files */

.workflow-checklist-files {
    flex: 0 0 100%;
    margin-left: 41px;
    padding-top: 3px;
}

.workflow-file-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 0;
    border-top: 1px dashed #e5eaf1;
}

.workflow-file-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 29px;
    height: 29px;
    flex-shrink: 0;
    border-radius: 7px;
    background: #edf5ff;
    color: #2878c7;
    font-size: 11px;
}

.workflow-file-information {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
}

.workflow-file-information strong {
    color: #475569;
    font-size: 11px;
    font-weight: 600;
    overflow-wrap: anywhere;
}

.workflow-file-information small {
    margin-top: 3px;
    color: #94a3b8;
    font-size: 10px;
}

.workflow-file-view {
    flex-shrink: 0;
    padding: 6px 10px;
    border: 1px solid #d5e6fa;
    border-radius: 7px;
    background: #fff;
    color: #1769c2;
    font-size: 10px;
    font-weight: 700;
    text-decoration: none;
}

.workflow-file-view:hover {
    border-color: #1769c2;
    background: #edf5ff;
    color: #075db8;
    text-decoration: none;
}

/* Unassigned documents */

.workflow-unassigned-section {
    margin-top: 25px;
    padding: 17px;
    border: 1px dashed #cbd5e1;
    border-radius: 10px;
    background: #fafbfc;
}

.workflow-unassigned-heading {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
}

.workflow-unassigned-heading strong {
    color: #475569;
    font-size: 12px;
}

.workflow-unassigned-heading p {
    margin: 4px 0 0;
    color: #94a3b8;
    font-size: 10px;
}

.workflow-unassigned-heading > span {
    color: #64748b;
    font-size: 10px;
    font-weight: 700;
}

.workflow-unassigned-section .workflow-file-item:first-of-type {
    border-top: 0;
}

.workflow-empty {
    padding: 13px 0;
    color: #94a3b8;
    font-size: 11px;
}

/* Responsive */

@media (max-width: 576px) {
    .workflow-overview-progress {
        padding: 15px;
    }

    .workflow-step {
        grid-template-columns: 32px minmax(0, 1fr);
        column-gap: 10px;
    }

    .workflow-step-circle {
        width: 31px;
        height: 31px;
    }

    .workflow-step-heading {
        flex-direction: column;
    }

    .workflow-step-documents {
        padding-right: 11px;
        padding-left: 11px;
    }

    .workflow-checklist-result {
        flex: 0 0 100%;
        margin-left: 41px;
    }

    .workflow-checklist-files {
        margin-left: 0;
    }
}










let documentsHTML = "";

if (documents.length === 0) {

    documentsHTML = `
        <div class="text-center text-muted py-5">
            <i class="fas fa-folder-open mb-3"
               style="font-size: 30px;"></i>

            <p class="mb-0">
                Belum ada dokumen yang diunggah.
            </p>
        </div>
    `;

} else {

    // Catat seluruh ID file yang sudah terhubung
    // dengan document snapshot.
    const assignedFileIds = new Set();

    let documentNumber = 0;

    // =========================================
    // WORKFLOW STAGES
    // =========================================

    for (const stage of workflowProgress.stages) {

        let stageHTML = "";
        let stageFileCount = 0;

        for (const workflowDocument of stage.documents) {

            const files = workflowDocument.files || [];

            if (files.length === 0) {
                continue;
            }

            let documentHTML = "";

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

        // Jangan tampilkan stage yang belum memiliki file.
        if (stageFileCount === 0) {
            continue;
        }

        documentsHTML += `
            <section class="workflow-current-stage">

                <div class="workflow-current-stage-heading">

                    <div class="workflow-current-stage-number">
                        ${stage.order}
                    </div>

                    <div class="workflow-current-stage-information">

                        <strong>
                            ${escapeHTML(stage.name)}
                        </strong>

                        <small>
                            ${stageFileCount} file tersimpan
                        </small>

                    </div>

                    <span class="workflow-current-stage-badge">
                        Workflow Stage
                    </span>

                </div>

                <div class="workflow-current-stage-content">
                    ${stageHTML}
                </div>

            </section>
        `;
    }


    // =========================================
    // LEGACY / UNASSIGNED DOCUMENTS
    // =========================================

    const unassignedDocuments = documents.filter(
        doc => !assignedFileIds.has(String(doc.id))
    );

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
            <section class="workflow-current-stage workflow-current-legacy">

                <div class="workflow-current-stage-heading">

                    <div class="workflow-current-stage-number">
                        <i class="fas fa-folder"></i>
                    </div>

                    <div class="workflow-current-stage-information">

                        <strong>
                            Dokumen Lainnya
                        </strong>

                        <small>
                            ${unassignedDocuments.length} file belum terhubung dengan workflow
                        </small>

                    </div>

                </div>

                <div class="workflow-current-stage-content">
                    ${legacyHTML}
                </div>

            </section>
        `;
    }

}








<!-- CURRENT DOCUMENTS -->
<div class="card border-0 shadow-sm mb-4 workflow-current-card">

    <div class="card-header bg-white border-0 px-4 pt-4">

        <div class="d-flex justify-content-between align-items-center flex-wrap">

            <div>
                <h5 class="workflow-heading mb-1">
                    Current Documents
                </h5>

                <p class="workflow-description mb-0">
                    Dokumen yang sudah tersimpan dan dikelompokkan berdasarkan tahapan workflow.
                </p>
            </div>

            <span class="workflow-current-total">
                <i class="fas fa-folder-open mr-1"></i>
                <%= totalDocuments %> Documents
            </span>

        </div>

    </div>


    <div class="card-body p-4 upload-card-body">

        <div id="mainDocListContainer">

            <%- documentsHTML %>

        </div>


        <div class="d-flex justify-content-between align-items-center mt-4 flex-wrap">

            <nav>
                <ul
                    class="pagination pagination-sm mb-0"
                    id="mainPaginationControls"
                ></ul>
            </nav>

            <button
                type="button"
                id="updateBtn"
                class="btn btn-primary d-none mt-2 mt-md-0"
            >
                Update
            </button>

        </div>

    </div>

</div>











/* =========================================
   UPDATE DATA - CURRENT DOCUMENTS
========================================= */

.workflow-current-card {
    border-radius: 13px !important;
}

.workflow-current-total {
    padding: 7px 12px;
    border-radius: 8px;
    background: #eff6ff;
    color: #1769c2;
    font-size: 11px;
    font-weight: 700;
}

/* Stage container */

.workflow-current-stage {
    margin-bottom: 17px;
    overflow: hidden;
    border: 1px solid #e3eaf2;
    border-radius: 11px;
    background: #fff;
}

.workflow-current-stage:last-child {
    margin-bottom: 0;
}

.workflow-current-stage-heading {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 15px 17px;
    border-bottom: 1px solid #e8edf4;
    background: #f8faff;
}

.workflow-current-stage-number {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    border-radius: 9px;
    background: #e6f1ff;
    color: #1769c2;
    font-size: 13px;
    font-weight: 800;
}

.workflow-current-stage-information {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
}

.workflow-current-stage-information strong {
    color: #26384d;
    font-size: 13px;
    font-weight: 700;
}

.workflow-current-stage-information small {
    margin-top: 3px;
    color: #94a3b8;
    font-size: 10px;
}

.workflow-current-stage-badge {
    padding: 5px 9px;
    border-radius: 6px;
    background: #edf5ff;
    color: #2878c7;
    font-size: 9px;
    font-weight: 700;
}

.workflow-current-stage-content {
    padding: 13px;
}

/* Document type group */

.workflow-current-document-group {
    margin-bottom: 12px;
    overflow: hidden;
    border: 1px solid #edf1f6;
    border-radius: 9px;
    background: #fff;
}

.workflow-current-document-group:last-child {
    margin-bottom: 0;
}

.workflow-current-document-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 13px;
    background: #fbfcfe;
    border-bottom: 1px solid #edf1f6;
}

.workflow-current-document-heading > div {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.workflow-current-document-heading strong {
    color: #475569;
    font-size: 12px;
}

.workflow-current-document-heading small {
    margin-top: 3px;
    color: #94a3b8;
    font-size: 10px;
}

.workflow-current-document-heading > span {
    flex-shrink: 0;
    color: #64748b;
    font-size: 10px;
    font-weight: 700;
}

.workflow-current-document-files {
    padding: 0 12px;
}

/* File row */

.workflow-current-file {
    margin: 0;
    padding: 15px 5px;
    border: 0;
    border-bottom: 1px solid #edf1f6;
}

.workflow-current-file:last-child {
    border-bottom: 0;
}

.workflow-current-file-content {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    width: 100%;
}

.workflow-current-file-number {
    flex-shrink: 0;
    padding-top: 2px;
    color: #94a3b8;
    font-size: 11px;
    font-weight: 700;
}

.workflow-current-file-information {
    flex: 1;
    min-width: 0;
}

.workflow-current-file-heading {
    display: flex;
    align-items: flex-start;
    gap: 12px;
}

.workflow-current-file .document-name {
    color: #334155;
    font-size: 12px;
    font-weight: 700;
    overflow-wrap: anywhere;
}

.workflow-current-file-name {
    margin-top: 4px;
    color: #94a3b8;
    font-size: 10px;
    overflow-wrap: anywhere;
}

.workflow-delete-label {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    gap: 5px;
    margin: 0;
    color: #dc2626;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
}

.workflow-delete-label input {
    margin: 0;
    cursor: pointer;
}

.workflow-current-file-actions {
    margin-top: 10px;
}

.workflow-current-view {
    display: inline-flex;
    align-items: center;
    padding: 6px 10px;
    border: 1px solid #d7e6f8;
    border-radius: 6px;
    background: #f7faff;
    color: #1769c2;
    font-size: 10px;
    font-weight: 700;
    text-decoration: none;
}

.workflow-current-view:hover {
    border-color: #1769c2;
    background: #edf5ff;
    color: #075db8;
    text-decoration: none;
}

/* Replacement */

.workflow-replacement {
    margin-top: 13px;
}

.workflow-replacement > label {
    display: block;
    margin-bottom: 7px;
    color: #64748b;
    font-size: 10px;
    font-weight: 700;
}

.workflow-replacement > label span {
    color: #94a3b8;
    font-weight: 400;
}

.workflow-replacement .custom-file {
    height: 37px;
}

.workflow-replacement .custom-file-label {
    height: 37px;
    padding: 9px 12px;
    border-color: #dce4ee;
    border-radius: 7px;
    background: #fff;
    color: #64748b;
    font-size: 10px;
    line-height: 18px;
}

.workflow-replacement .custom-file-label::after {
    height: 35px;
    padding: 8px 12px;
    border-radius: 0 6px 6px 0;
    background: #f1f5f9;
    color: #475569;
    font-size: 10px;
}

/* Legacy documents */

.workflow-current-legacy {
    border-style: dashed;
}

.workflow-current-legacy .workflow-current-stage-heading {
    background: #fafbfc;
}

@media (max-width: 576px) {
    .workflow-current-stage-heading {
        padding: 13px;
    }

    .workflow-current-stage-content {
        padding: 8px;
    }

    .workflow-current-file-heading {
        flex-direction: column;
    }

    .workflow-delete-label {
        align-self: flex-start;
    }

    .workflow-current-stage-badge {
        display: none;
    }
}


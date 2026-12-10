
<!-- CURRENT DOCUMENTS -->
<section class="ud-panel">

    <div class="ud-panel-header">

        <div>
            <span class="ud-eyebrow">DOCUMENT OVERVIEW</span>

            <h5>Current Documents</h5>

            <p>
                Kelola dokumen yang sudah tersimpan berdasarkan tahapan integrasi.
            </p>
        </div>

        <div class="ud-document-total">
            <strong><%= totalDocuments %></strong>
            <span>Documents</span>
        </div>

    </div>


    <% if (workflowProgress) { %>

        <div class="ud-current-context">

            <div class="ud-context-indicator"></div>

            <div class="ud-context-information">

                <% if (activeStage) { %>

                    <small>TAHAPAN AKTIF</small>

                    <strong>
                        <%= activeStage.name %>
                    </strong>

                    <span>
                        Lengkapi dokumen pada tahapan ini untuk melanjutkan proses.
                    </span>

                <% } else { %>

                    <small>WORKFLOW STATUS</small>

                    <strong>Seluruh tahapan telah selesai</strong>

                    <span>
                        Semua dokumen wajib telah terpenuhi.
                    </span>

                <% } %>

            </div>

            <% if (activeStage) { %>

                <div class="ud-context-progress">
                    <strong>
                        <%= activeStage.completedRequired %>/<%= activeStage.totalRequired %>
                    </strong>

                    <span>Dokumen</span>
                </div>

            <% } else { %>

                <span class="ud-completed-label">
                    Completed
                </span>

            <% } %>

        </div>

    <% } %>


    <div class="ud-panel-body">

        <div id="mainDocListContainer">
            <%- documentsHTML %>
        </div>


        <div class="ud-document-footer">

            <nav>
                <ul
                    class="pagination pagination-sm mb-0"
                    id="mainPaginationControls"
                ></ul>
            </nav>

            <button
                type="button"
                id="updateBtn"
                class="btn btn-primary d-none"
            >
                Save Changes
            </button>

        </div>

    </div>

</section>


<!-- UPLOAD NEW DOCUMENTS -->
<section class="ud-panel ud-upload-panel">

    <div class="ud-panel-header">

        <div>
            <span class="ud-eyebrow">DOCUMENT UPLOAD</span>

            <h5>Upload New Documents</h5>

            <p>
                Tambahkan dokumen baru ke dalam integrasi ini.
            </p>
        </div>

        <% if (workflowProgress && activeStage) { %>

            <span class="ud-upload-stage-label">
                <span></span>
                <%= activeStage.name %>
            </span>

        <% } else if (!workflowProgress) { %>

            <span class="ud-upload-stage-label">
                Legacy Integration
            </span>

        <% } %>

    </div>


    <div class="ud-panel-body">

        <% if (workflowProgress && !activeStage) { %>

            <div class="ud-upload-completed">

                <div class="ud-upload-completed-icon">✓</div>

                <div>
                    <strong>Workflow telah selesai</strong>

                    <p>
                        Seluruh dokumen wajib sudah terpenuhi.
                        Tidak ada jenis dokumen workflow tambahan yang perlu diunggah.
                    </p>
                </div>

            </div>

            <!-- Keep required elements available for existing JavaScript -->
            <div hidden>
                <%- include('./partials/dropzone.ejs', {
                    dropzoneId: 'dropzone',
                    inputId: 'newInput'
                }) %>
            </div>

        <% } else { %>

            <% if (workflowProgress && activeStage) { %>

                <div class="ud-upload-instruction">

                    <strong>Dokumen untuk tahap <%= activeStage.name %></strong>

                    <p>
                        Pilih file yang ingin diunggah, kemudian tentukan jenis
                        dokumen sesuai daftar pada tahapan aktif.
                    </p>

                </div>

            <% } else { %>

                <div class="ud-upload-instruction">

                    <strong>Tambahkan dokumen integrasi</strong>

                    <p>
                        Pilih file dan masukkan nama dokumen sebelum menyimpan.
                    </p>

                </div>

            <% } %>


            <%- include('./partials/dropzone.ejs', {
                dropzoneId: 'dropzone',
                inputId: 'newInput'
            }) %>

        <% } %>


        <div id="newList" class="ud-new-document-list"></div>

        <%- include('./partials/document_list_item.ejs') %>


        <div class="ud-upload-footer">

            <div class="ud-upload-note">
                <span>i</span>
                <p>
                    File akan diperiksa kembali sebelum disimpan.
                </p>
            </div>

            <button
                type="button"
                id="saveBtn"
                class="btn btn-primary d-none"
            >
                Upload Documents
            </button>

        </div>

    </div>

</section>









const lastStage = workflowProgress.stages[
    workflowProgress.stages.length - 1
];

const shouldOpenStage =
    stage.status === "IN_PROGRESS" ||
    (
        workflowProgress.isCompleted &&
        String(stage.id) === String(lastStage.id)
    );

let stageStatusLabel = "Belum Dimulai";
let stageStatusClass = "is-pending";

if (stage.status === "COMPLETED") {
    stageStatusLabel = "Selesai";
    stageStatusClass = "is-completed";
} else if (stage.status === "IN_PROGRESS") {
    stageStatusLabel = "Sedang Berjalan";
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
                    ${stageFileCount} file tersimpan
                    · ${stage.completedRequired}/${stage.totalRequired}
                    dokumen wajib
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








documentsHTML += `
    <details class="ud-stage-accordion ud-legacy-accordion" open>

        <summary class="ud-stage-summary">

            <div class="ud-stage-number">
                <i class="fas fa-folder"></i>
            </div>

            <div class="ud-stage-information">

                <strong>
                    ${workflowProgress
                        ? "Dokumen Lainnya"
                        : "Daftar Dokumen"}
                </strong>

                <small>
                    ${workflowProgress
                        ? `${unassignedDocuments.length} file belum terhubung dengan workflow`
                        : `${unassignedDocuments.length} dokumen tersimpan`}
                </small>

            </div>

            <div class="ud-stage-meta">
                <span class="ud-stage-status is-pending">
                    Dokumen lainnya
                </span>
            </div>

            <span class="ud-stage-chevron"></span>

        </summary>

        <div class="ud-stage-content">

            ${legacyHTML}

        </div>

    </details>
`;







/* =========================================
   UPDATE DATA - PAGE REDESIGN
========================================= */

/* Main panel */

.ud-panel {
    margin-bottom: 24px;
    overflow: hidden;
    border: 1px solid #e5eaf1;
    border-radius: 12px;
    background: #ffffff;
}

.ud-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    padding: 23px 25px;
    border-bottom: 1px solid #edf0f4;
}

.ud-panel-header h5 {
    margin: 5px 0 0;
    color: #26384d;
    font-size: 16px;
    font-weight: 700;
}

.ud-panel-header p {
    margin: 6px 0 0;
    color: #8491a3;
    font-size: 11px;
}

.ud-eyebrow {
    color: #94a0af;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.8px;
}

.ud-document-total {
    display: flex;
    align-items: baseline;
    gap: 6px;
    flex-shrink: 0;
    color: #8491a3;
    font-size: 10px;
}

.ud-document-total strong {
    color: #26384d;
    font-size: 20px;
    font-weight: 700;
}


/* Current stage context */

.ud-current-context {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 20px 25px 0;
    padding: 14px 16px;
    border: 1px solid #dce8f5;
    border-radius: 8px;
    background: #f7faff;
}

.ud-context-indicator {
    width: 9px;
    height: 9px;
    flex-shrink: 0;
    border-radius: 50%;
    background: #2878c7;
}

.ud-context-information {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.ud-context-information small {
    color: #8491a3;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.5px;
}

.ud-context-information strong {
    color: #26384d;
    font-size: 12px;
    font-weight: 700;
}

.ud-context-information > span {
    color: #8491a3;
    font-size: 10px;
}

.ud-context-progress {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    flex-shrink: 0;
}

.ud-context-progress strong {
    color: #1769c2;
    font-size: 14px;
    font-weight: 700;
}

.ud-context-progress span {
    color: #8491a3;
    font-size: 9px;
}

.ud-completed-label {
    flex-shrink: 0;
    color: #23834e;
    font-size: 11px;
    font-weight: 700;
}


/* Panel body */

.ud-panel-body {
    padding: 20px 25px 23px;
}

.ud-document-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    margin-top: 20px;
    flex-wrap: wrap;
}

.ud-document-footer .pagination {
    margin-bottom: 0;
}

.ud-document-footer .page-link {
    color: #64748b;
    border-color: #e5eaf1;
    font-size: 11px;
}

.ud-document-footer .page-item.active .page-link {
    border-color: #2878c7;
    background: #2878c7;
    color: #ffffff;
}

.ud-document-footer .btn {
    min-width: 125px;
    padding: 9px 17px;
    font-size: 11px;
    font-weight: 600;
}


/* Stage accordion */

.ud-stage-accordion {
    margin-bottom: 10px;
    overflow: hidden;
    border: 1px solid #e5eaf1;
    border-radius: 9px;
    background: #ffffff;
}

.ud-stage-accordion:last-child {
    margin-bottom: 0;
}

.ud-stage-accordion.is-active {
    border-color: #b9d4f0;
}

.ud-stage-summary {
    display: flex;
    align-items: center;
    gap: 13px;
    min-height: 70px;
    padding: 13px 16px;
    cursor: pointer;
    list-style: none;
}

.ud-stage-summary::-webkit-details-marker {
    display: none;
}

.ud-stage-summary::marker {
    content: "";
}

.ud-stage-summary:hover {
    background: #fafbfd;
}

.ud-stage-accordion.is-active > .ud-stage-summary {
    background: #f8fbff;
}

.ud-stage-number {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 35px;
    height: 35px;
    flex-shrink: 0;
    border: 1px solid #e2e8ef;
    border-radius: 8px;
    background: #f7f8fa;
    color: #8491a3;
    font-size: 11px;
    font-weight: 700;
}

.ud-stage-accordion.is-active .ud-stage-number {
    border-color: #c9def4;
    background: #eaf3fd;
    color: #1769c2;
}

.ud-stage-accordion.is-completed .ud-stage-number {
    border-color: #d6eadc;
    background: #f0f8f2;
    color: #23834e;
}

.ud-stage-information {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
}

.ud-stage-information strong {
    color: #334155;
    font-size: 12px;
    font-weight: 700;
}

.ud-stage-accordion.is-active
.ud-stage-information strong {
    color: #1769c2;
}

.ud-stage-information small {
    color: #94a0af;
    font-size: 10px;
}

.ud-stage-meta {
    flex-shrink: 0;
}

.ud-stage-status {
    font-size: 10px;
    font-weight: 700;
}

.ud-stage-status.is-completed {
    color: #23834e;
}

.ud-stage-status.is-active {
    color: #1769c2;
}

.ud-stage-status.is-pending {
    color: #94a0af;
}


/* Chevron */

.ud-stage-chevron {
    width: 8px;
    height: 8px;
    flex-shrink: 0;
    margin: 0 3px 4px 8px;
    transform: rotate(45deg);
    border-right: 1.5px solid #94a0af;
    border-bottom: 1.5px solid #94a0af;
    transition: transform 0.2s ease;
}

.ud-stage-accordion[open] .ud-stage-chevron {
    margin-bottom: -4px;
    transform: rotate(225deg);
}


/* Accordion content */

.ud-stage-content {
    padding: 8px 16px 15px;
    border-top: 1px solid #edf0f4;
}


/* Existing document groups */

.ud-stage-content .workflow-current-document-group {
    margin-bottom: 10px;
    overflow: hidden;
    border: 1px solid #edf0f4;
    border-radius: 8px;
    background: #ffffff;
}

.ud-stage-content .workflow-current-document-group:last-child {
    margin-bottom: 0;
}

.ud-stage-content .workflow-current-document-heading {
    padding: 12px 14px;
    background: #fafbfd;
}

.ud-stage-content .workflow-current-document-heading strong {
    color: #475569;
    font-size: 11px;
}

.ud-stage-content .workflow-current-document-heading small {
    color: #94a0af;
    font-size: 9px;
}

.ud-stage-content .workflow-current-document-files {
    padding: 0 13px;
}


/* Existing file rows */

.ud-stage-content .workflow-current-file {
    padding: 14px 3px;
    border-bottom: 1px solid #edf0f4;
}

.ud-stage-content .workflow-current-file:last-child {
    border-bottom: 0;
}

.ud-stage-content .workflow-current-file-information {
    min-width: 0;
}

.ud-stage-content .document-name {
    color: #334155;
    font-size: 11px;
    font-weight: 700;
}

.ud-stage-content .workflow-current-file-name {
    color: #94a0af;
    font-size: 10px;
    overflow-wrap: anywhere;
}

.ud-stage-content .workflow-delete-label {
    color: #c24141;
    font-size: 10px;
}

.ud-stage-content .workflow-current-view {
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 10px;
}

.ud-stage-content .workflow-replacement {
    margin-top: 12px;
}

.ud-stage-content .workflow-replacement > label {
    color: #64748b;
    font-size: 10px;
}

.ud-stage-content .workflow-replacement .custom-file-label {
    font-size: 10px;
}


/* Legacy accordion */

.ud-legacy-accordion {
    border-style: dashed;
}

.ud-legacy-accordion > .ud-stage-summary {
    background: #fafbfd;
}


/* Upload panel */

.ud-upload-panel {
    margin-top: 24px;
}

.ud-upload-stage-label {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    flex-shrink: 0;
    padding: 7px 10px;
    border-radius: 6px;
    background: #edf5ff;
    color: #1769c2;
    font-size: 10px;
    font-weight: 700;
}

.ud-upload-stage-label > span {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #2878c7;
}

.ud-upload-instruction {
    margin-bottom: 17px;
}

.ud-upload-instruction strong {
    color: #334155;
    font-size: 12px;
    font-weight: 700;
}

.ud-upload-instruction p {
    margin: 5px 0 0;
    color: #8491a3;
    font-size: 11px;
    line-height: 1.6;
}


/* New file list */

.ud-new-document-list {
    margin-top: 18px;
}

.ud-new-document-list:empty {
    display: none;
}

.ud-new-document-list .file-row {
    margin-bottom: 10px;
    padding: 15px;
    border: 1px solid #e5eaf1;
    border-radius: 8px;
    background: #ffffff;
}

.ud-new-document-list .document-name-label {
    color: #334155;
    font-size: 11px;
    font-weight: 700;
}

.ud-new-document-list .doc-name {
    min-height: 37px;
    border-color: #dce3eb;
    border-radius: 6px;
    font-size: 11px;
}

.ud-new-document-list .file-name {
    color: #8491a3;
    font-size: 10px;
}

.ud-new-document-list .remove-file {
    font-size: 10px;
}


/* Upload footer */

.ud-upload-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    margin-top: 20px;
    flex-wrap: wrap;
}

.ud-upload-note {
    display: flex;
    align-items: center;
    gap: 8px;
}

.ud-upload-note > span {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 17px;
    height: 17px;
    flex-shrink: 0;
    border: 1px solid #dce3eb;
    border-radius: 50%;
    color: #8491a3;
    font-size: 10px;
    font-weight: 700;
}

.ud-upload-note p {
    margin: 0;
    color: #94a0af;
    font-size: 10px;
}

.ud-upload-footer .btn {
    min-width: 145px;
    padding: 9px 17px;
    font-size: 11px;
    font-weight: 600;
}


/* Completed workflow */

.ud-upload-completed {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 17px;
    border: 1px solid #dcebe1;
    border-radius: 8px;
    background: #f7fbf8;
}

.ud-upload-completed-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 29px;
    height: 29px;
    flex-shrink: 0;
    border-radius: 50%;
    background: #e5f3e9;
    color: #23834e;
    font-size: 14px;
    font-weight: 700;
}

.ud-upload-completed strong {
    color: #286b43;
    font-size: 12px;
}

.ud-upload-completed p {
    margin: 5px 0 0;
    color: #718477;
    font-size: 10px;
    line-height: 1.6;
}


/* Responsive */

@media (max-width: 767px) {

    .ud-panel-header {
        padding: 19px;
    }

    .ud-panel-body {
        padding: 17px 19px 20px;
    }

    .ud-current-context {
        margin-right: 19px;
        margin-left: 19px;
    }

    .ud-stage-summary {
        gap: 10px;
        padding: 12px;
    }

    .ud-stage-content {
        padding-right: 11px;
        padding-left: 11px;
    }

}


@media (max-width: 480px) {

    .ud-panel-header {
        align-items: flex-start;
    }

    .ud-document-total {
        flex-direction: column;
        align-items: flex-end;
        gap: 0;
    }

    .ud-current-context {
        align-items: flex-start;
        flex-wrap: wrap;
        padding: 12px;
    }

    .ud-context-information {
        flex-basis: calc(100% - 25px);
    }

    .ud-context-progress {
        margin-left: 21px;
        align-items: flex-start;
    }

    .ud-stage-summary {
        flex-wrap: wrap;
    }

    .ud-stage-information {
        flex-basis: calc(100% - 65px);
    }

    .ud-stage-meta {
        margin-left: 45px;
    }

    .ud-stage-chevron {
        margin-left: auto;
    }

    .ud-document-footer {
        align-items: flex-start;
        flex-direction: column;
    }

    .ud-upload-footer {
        align-items: stretch;
        flex-direction: column;
    }

    .ud-upload-footer .btn {
        width: 100%;
    }

}

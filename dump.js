
<!-- Workflow Progress -->
<div class="card border-0 shadow-sm mb-4 workflow-progress-card">
    <div class="card-body p-4">

        <div class="d-flex justify-content-between align-items-start flex-wrap mb-3">
            <div>
                <h5 class="workflow-heading mb-1">
                    Workflow Progress
                </h5>
                <p class="workflow-description mb-0">
                    Progress kelengkapan dokumen integrasi.
                </p>
            </div>

            <% if (workflowProgress.isCompleted) { %>
                <span class="workflow-status completed">
                    Selesai
                </span>
            <% } else { %>
                <span class="workflow-status in-progress">
                    Sedang Berjalan
                </span>
            <% } %>
        </div>

        <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="workflow-count">
                <%= workflowProgress.completedRequired %>
                dari
                <%= workflowProgress.totalRequired %>
                dokumen wajib
            </span>

            <strong class="workflow-percentage">
                <%= workflowProgress.overallPercent %>%
            </strong>
        </div>

        <div class="progress workflow-progress-bar">
            <div
                class="progress-bar"
                role="progressbar"
                style="width: <%= workflowProgress.overallPercent %>%"
                aria-valuenow="<%= workflowProgress.overallPercent %>"
                aria-valuemin="0"
                aria-valuemax="100"
            ></div>
        </div>

        <% if (workflowProgress.activeStage) { %>
            <div class="workflow-active-info mt-3">
                <span class="workflow-active-label">
                    Tahapan saat ini
                </span>

                <strong>
                    <%= workflowProgress.activeStage.name %>
                </strong>
            </div>
        <% } else { %>
            <div class="workflow-active-info completed-info mt-3">
                Seluruh tahapan workflow telah selesai.
            </div>
        <% } %>

    </div>
</div>

<!-- Workflow Stages -->
<div class="card border-0 shadow-sm mb-4 workflow-stages-card">
    <div class="card-header bg-white border-0 px-4 pt-4">
        <h5 class="workflow-heading mb-1">
            Integration Workflow
        </h5>

        <p class="workflow-description mb-0">
            Status dan kelengkapan dokumen setiap tahapan.
        </p>
    </div>

    <div class="card-body p-4">

        <% workflowProgress.stages.forEach((stage, index) => { %>

            <div class="workflow-stage">

                <div class="workflow-stage-header">

                    <div class="workflow-stage-number
                        <% if (stage.status === 'COMPLETED') { %>
                            completed
                        <% } else if (stage.status === 'IN_PROGRESS') { %>
                            active
                        <% } else { %>
                            pending
                        <% } %>
                    ">
                        <% if (stage.status === 'COMPLETED') { %>
                            <i class="fas fa-check"></i>
                        <% } else { %>
                            <%= index + 1 %>
                        <% } %>
                    </div>

                    <div class="workflow-stage-info">
                        <div class="workflow-stage-title">
                            <%= stage.name %>
                        </div>

                        <div class="workflow-stage-description">
                            <%= stage.completedRequired %>
                            dari
                            <%= stage.totalRequired %>
                            dokumen wajib terpenuhi
                        </div>
                    </div>

                    <div class="workflow-stage-status">
                        <% if (stage.status === 'COMPLETED') { %>
                            <span class="workflow-status completed">
                                Selesai
                            </span>
                        <% } else if (stage.status === 'IN_PROGRESS') { %>
                            <span class="workflow-status in-progress">
                                Sedang Berjalan
                            </span>
                        <% } else { %>
                            <span class="workflow-status pending">
                                Belum Dimulai
                            </span>
                        <% } %>
                    </div>

                </div>

                <details class="workflow-stage-details"
                    <% if (stage.status === 'IN_PROGRESS') { %>
                        open
                    <% } %>
                >
                    <summary>
                        Lihat checklist dokumen
                    </summary>

                    <div class="workflow-document-list">

                        <% if (stage.documents.length === 0) { %>

                            <div class="workflow-empty">
                                Belum ada jenis dokumen pada tahapan ini.
                            </div>

                        <% } else { %>

                            <% stage.documents.forEach((document) => { %>

                                <div class="workflow-document-item">

                                    <div class="workflow-document-main">

                                        <div class="workflow-document-icon
                                            <% if (document.isComplete) { %>
                                                uploaded
                                            <% } else { %>
                                                missing
                                            <% } %>
                                        ">
                                            <% if (document.isComplete) { %>
                                                <i class="fas fa-check"></i>
                                            <% } else { %>
                                                <i class="fas fa-file-alt"></i>
                                            <% } %>
                                        </div>

                                        <div class="workflow-document-info">
                                            <div class="workflow-document-name">
                                                <%= document.name %>
                                            </div>

                                            <div class="workflow-document-meta">
                                                <% if (document.isRequired) { %>
                                                    <span class="document-required">
                                                        Wajib
                                                    </span>
                                                <% } else { %>
                                                    <span class="document-optional">
                                                        Opsional
                                                    </span>
                                                <% } %>
                                            </div>
                                        </div>

                                    </div>

                                    <div class="workflow-document-result">

                                        <% if (document.isComplete) { %>
                                            <span class="document-complete-label">
                                                <%= document.uploadedFileCount %>
                                                file tersedia
                                            </span>
                                        <% } else { %>
                                            <span class="document-missing-label">
                                                Belum diunggah
                                            </span>
                                        <% } %>

                                    </div>

                                    <% if (document.files.length > 0) { %>

                                        <div class="workflow-file-list">

                                            <% document.files.forEach((file) => { %>

                                                <div class="workflow-file-item">
                                                    <i class="fas fa-paperclip"></i>

                                                    <span>
                                                        <%= file.original_filename %>
                                                    </span>

                                                    <a
                                                        href="/view_file?documentId=<%= file.id %>"
                                                        target="_blank"
                                                        class="workflow-file-view"
                                                    >
                                                        Lihat
                                                    </a>
                                                </div>

                                            <% }) %>

                                        </div>

                                    <% } %>

                                </div>

                            <% }) %>

                        <% } %>

                    </div>
                </details>

            </div>

        <% }) %>

    </div>
</div>











/* ========================================
   WORKFLOW PROGRESS
======================================== */

.workflow-progress-card,
.workflow-stages-card {
    border-radius: 12px !important;
}

.workflow-heading {
    color: var(--text-main);
    font-size: 16px;
    font-weight: 700;
}

.workflow-description {
    color: var(--text-muted);
    font-size: 12px;
}

.workflow-count {
    color: #64748b;
    font-size: 12px;
}

.workflow-percentage {
    color: var(--primary);
    font-size: 19px;
}

.workflow-progress-bar {
    height: 9px;
    overflow: hidden;
    border-radius: 20px;
    background: #eaf0f7;
}

.workflow-progress-bar .progress-bar {
    border-radius: 20px;
    background: var(--primary);
    transition: width 0.3s ease;
}

.workflow-active-info {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding: 11px 13px;
    border: 1px solid #dceaff;
    border-radius: 8px;
    background: #f3f8ff;
    color: #24558b;
    font-size: 12px;
}

.workflow-active-label {
    color: #718096;
}

.workflow-active-info.completed-info {
    border-color: #ccebd8;
    background: #f0faf4;
    color: #15803d;
}

/* Stage */

.workflow-stage {
    padding: 17px 0;
    border-bottom: 1px solid #edf0f5;
}

.workflow-stage:first-child {
    padding-top: 0;
}

.workflow-stage:last-child {
    padding-bottom: 0;
    border-bottom: 0;
}

.workflow-stage-header {
    display: flex;
    align-items: center;
    gap: 13px;
}

.workflow-stage-number {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    border-radius: 50%;
    font-size: 12px;
    font-weight: 700;
}

.workflow-stage-number.completed {
    background: #dcfce7;
    color: #15803d;
}

.workflow-stage-number.active {
    background: #eaf3ff;
    color: var(--primary);
}

.workflow-stage-number.pending {
    background: #f1f5f9;
    color: #94a3b8;
}

.workflow-stage-info {
    flex: 1;
    min-width: 0;
}

.workflow-stage-title {
    color: var(--text-main);
    font-size: 13px;
    font-weight: 700;
}

.workflow-stage-description {
    margin-top: 3px;
    color: var(--text-muted);
    font-size: 11px;
}

/* Status labels */

.workflow-status {
    display: inline-flex;
    align-items: center;
    padding: 6px 10px;
    border-radius: 20px;
    font-size: 10px;
    font-weight: 700;
    white-space: nowrap;
}

.workflow-status.completed {
    background: #e9f9ef;
    color: #15803d;
}

.workflow-status.in-progress {
    background: #eaf3ff;
    color: #1769aa;
}

.workflow-status.pending {
    background: #f1f5f9;
    color: #64748b;
}

/* Stage details */

.workflow-stage-details {
    margin: 13px 0 0 47px;
}

.workflow-stage-details summary {
    color: var(--primary);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    outline: none;
}

.workflow-stage-details summary:hover {
    color: var(--primary-dark);
}

.workflow-document-list {
    margin-top: 12px;
    padding: 5px 13px;
    border: 1px solid #edf0f5;
    border-radius: 9px;
    background: #fbfcfe;
}

.workflow-document-item {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    padding: 12px 0;
    border-bottom: 1px solid #edf0f5;
}

.workflow-document-item:last-child {
    border-bottom: 0;
}

.workflow-document-main {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 180px;
    gap: 10px;
}

.workflow-document-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    flex-shrink: 0;
    border-radius: 8px;
    font-size: 12px;
}

.workflow-document-icon.uploaded {
    background: #e9f9ef;
    color: #15803d;
}

.workflow-document-icon.missing {
    background: #f1f5f9;
    color: #94a3b8;
}

.workflow-document-info {
    min-width: 0;
}

.workflow-document-name {
    color: #334155;
    font-size: 12px;
    font-weight: 600;
    overflow-wrap: anywhere;
}

.workflow-document-meta {
    margin-top: 3px;
}

.document-required,
.document-optional {
    font-size: 10px;
    font-weight: 600;
}

.document-required {
    color: #64748b;
}

.document-optional {
    color: #94a3b8;
}

.workflow-document-result {
    font-size: 10px;
    font-weight: 600;
}

.document-complete-label {
    color: #15803d;
}

.document-missing-label {
    color: #94a3b8;
}

.workflow-file-list {
    flex: 0 0 100%;
    margin-left: 40px;
}

.workflow-file-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 0;
    color: #64748b;
    font-size: 10px;
}

.workflow-file-item span {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
}

.workflow-file-view {
    color: var(--primary);
    font-weight: 600;
    text-decoration: none;
}

.workflow-file-view:hover {
    color: var(--primary-dark);
    text-decoration: underline;
}

.workflow-empty {
    padding: 12px 0;
    color: #94a3b8;
    font-size: 11px;
}

/* Responsive */

@media (max-width: 576px) {
    .workflow-stage-header {
        align-items: flex-start;
        flex-wrap: wrap;
    }

    .workflow-stage-status {
        margin-left: 47px;
    }

    .workflow-stage-details {
        margin-left: 0;
    }

    .workflow-document-result {
        flex: 0 0 100%;
        margin-left: 40px;
    }

    .workflow-file-list {
        margin-left: 0;
    }
}








http://localhost:3000/read_data?id=147
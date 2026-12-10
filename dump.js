
<% if (workflowProgress) { %>

    <!-- INTEGRATION WORKFLOW -->
    <section class="iw-card">

        <!-- WORKFLOW HEADER -->
        <div class="iw-header">
            <div>
                <h5>Integration Workflow</h5>
                <p>
                    Monitoring progres dan kelengkapan dokumen integrasi.
                </p>
            </div>

            <span class="iw-overall-status <%= workflowProgress.isCompleted ? 'is-completed' : 'is-progress' %>">
                <span class="iw-status-dot"></span>
                <%= workflowProgress.isCompleted ? 'Completed' : 'In Progress' %>
            </span>
        </div>


        <!-- OVERALL PROGRESS -->
        <div class="iw-progress-section">

            <div class="iw-progress-top">

                <div>
                    <span class="iw-label">Overall Progress</span>

                    <div class="iw-progress-count">
                        <strong>
                            <%= workflowProgress.completedRequired %>
                        </strong>
                        <span>
                            dari <%= workflowProgress.totalRequired %>
                            dokumen wajib
                        </span>
                    </div>
                </div>

                <div class="iw-progress-percentage">
                    <%= workflowProgress.overallPercent %>%
                </div>

            </div>

            <div class="iw-progress-track">
                <div
                    class="iw-progress-fill"
                    data-progress-value="<%= workflowProgress.overallPercent %>"
                ></div>
            </div>

            <div class="iw-progress-footer">
                <span>
                    <%= workflowProgress.completedRequired %>
                    dokumen terpenuhi
                </span>

                <span>
                    <%= workflowProgress.totalRequired - workflowProgress.completedRequired %>
                    dokumen belum terpenuhi
                </span>
            </div>

        </div>


        <!-- CURRENT STAGE -->
        <div class="iw-current-stage">

            <% if (workflowProgress.activeStage) { %>

                <div class="iw-current-indicator"></div>

                <div class="iw-current-content">
                    <span class="iw-label">TAHAPAN SAAT INI</span>

                    <strong>
                        <%= workflowProgress.activeStage.name %>
                    </strong>
                </div>

                <span class="iw-current-count">
                    <%= workflowProgress.activeStage.completedRequired %>
                    /
                    <%= workflowProgress.activeStage.totalRequired %>
                    dokumen
                </span>

            <% } else { %>

                <div class="iw-current-indicator is-completed"></div>

                <div class="iw-current-content">
                    <span class="iw-label">STATUS INTEGRASI</span>

                    <strong>
                        Seluruh tahapan telah selesai
                    </strong>
                </div>

                <span class="iw-current-count is-completed">
                    100% selesai
                </span>

            <% } %>

        </div>


        <!-- STAGE LIST -->
        <div class="iw-stage-section">

            <div class="iw-section-heading">
                <div>
                    <h6>Rincian Tahapan</h6>
                    <p>
                        Buka setiap tahapan untuk melihat kelengkapan dokumen.
                    </p>
                </div>

                <span>
                    <%= workflowProgress.stages.length %> tahapan
                </span>
            </div>


            <div class="iw-stage-list">

                <% workflowProgress.stages.forEach((stage, index) => { %>

                    <details
                        class="iw-stage <%= stage.status === 'COMPLETED' ? 'is-completed' : stage.status === 'IN_PROGRESS' ? 'is-active' : 'is-pending' %>"
                        <%= stage.status === 'IN_PROGRESS' || (workflowProgress.isCompleted && index === workflowProgress.stages.length - 1) ? 'open' : '' %>
                    >

                        <!-- STAGE SUMMARY -->
                        <summary class="iw-stage-summary">

                            <div class="iw-stage-number">
                                <% if (stage.status === 'COMPLETED') { %>
                                    <span class="iw-checkmark">✓</span>
                                <% } else { %>
                                    <%= String(index + 1).padStart(2, '0') %>
                                <% } %>
                            </div>


                            <div class="iw-stage-info">
                                <strong>
                                    <%= stage.name %>
                                </strong>

                                <span>
                                    <%= stage.completedRequired %>
                                    dari
                                    <%= stage.totalRequired %>
                                    dokumen wajib
                                </span>
                            </div>


                            <div class="iw-stage-status">

                                <% if (stage.status === 'COMPLETED') { %>

                                    <span class="iw-status-text is-completed">
                                        Selesai
                                    </span>

                                <% } else if (stage.status === 'IN_PROGRESS') { %>

                                    <span class="iw-status-text is-active">
                                        Sedang Berjalan
                                    </span>

                                <% } else { %>

                                    <span class="iw-status-text is-pending">
                                        Belum Dimulai
                                    </span>

                                <% } %>

                            </div>


                            <span class="iw-chevron"></span>

                        </summary>


                        <!-- STAGE CONTENT -->
                        <div class="iw-stage-content">

                            <% if (stage.documents.length === 0) { %>

                                <div class="iw-empty">
                                    Belum ada jenis dokumen pada tahapan ini.
                                </div>

                            <% } else { %>

                                <% stage.documents.forEach((document) => { %>

                                    <div class="iw-document">

                                        <!-- DOCUMENT ROW -->
                                        <div class="iw-document-row">

                                            <div class="iw-document-info">

                                                <span class="iw-document-indicator <%= document.isComplete ? 'is-complete' : 'is-incomplete' %>">
                                                    <%= document.isComplete ? '✓' : '–' %>
                                                </span>

                                                <div>
                                                    <strong>
                                                        <%= document.name %>
                                                    </strong>

                                                    <small>
                                                        <%= document.isRequired ? 'Wajib' : 'Opsional' %>
                                                    </small>
                                                </div>

                                            </div>


                                            <div class="iw-document-status">

                                                <% if (document.isComplete) { %>

                                                    <span class="is-complete">
                                                        <%= document.uploadedFileCount %>
                                                        file tersedia
                                                    </span>

                                                <% } else if (document.isRequired) { %>

                                                    <span class="is-incomplete">
                                                        Belum diunggah
                                                    </span>

                                                <% } else { %>

                                                    <span class="is-optional">
                                                        Belum diunggah
                                                    </span>

                                                <% } %>

                                            </div>

                                        </div>


                                        <!-- FILE LIST -->
                                        <% if (document.files.length > 0) { %>

                                            <div class="iw-file-list">

                                                <% document.files.forEach((file) => { %>

                                                    <div class="iw-file">

                                                        <div class="iw-file-info">
                                                            <span class="iw-file-symbol">FILE</span>

                                                            <div>
                                                                <strong>
                                                                    <%= file.original_filename %>
                                                                </strong>

                                                                <small>
                                                                    <%= (
                                                                        Number(file.file_size) /
                                                                        (1024 * 1024)
                                                                    ).toFixed(2) %>
                                                                    MB
                                                                </small>
                                                            </div>
                                                        </div>

                                                        <a
                                                            href="/view_file?documentId=<%= file.id %>"
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            class="iw-file-link"
                                                        >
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

                    </details>

                <% }) %>

            </div>

        </div>


        <!-- OTHER DOCUMENTS -->
        <% if (unassignedDocumentsHTML) { %>

            <div class="iw-other-documents">
                <%- unassignedDocumentsHTML %>
            </div>

        <% } %>

    </section>


<% } else { %>









/* =========================================
   INTEGRATION WORKFLOW - REDESIGN
========================================= */

.iw-card {
    overflow: hidden;
    margin-bottom: 24px;
    border: 1px solid #e5eaf1;
    border-radius: 12px;
    background: #ffffff;
}

/* Header */

.iw-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    padding: 24px 26px;
    border-bottom: 1px solid #edf0f4;
}

.iw-header h5 {
    margin: 0;
    color: #1e293b;
    font-size: 17px;
    font-weight: 700;
}

.iw-header p {
    margin: 6px 0 0;
    color: #8491a3;
    font-size: 12px;
}

.iw-overall-status {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    flex-shrink: 0;
    padding: 7px 11px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
}

.iw-overall-status.is-progress {
    background: #edf5ff;
    color: #1769c2;
}

.iw-overall-status.is-completed {
    background: #edf8f1;
    color: #23834e;
}

.iw-status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
}


/* Overall progress */

.iw-progress-section {
    padding: 23px 26px 20px;
    border-bottom: 1px solid #edf0f4;
}

.iw-progress-top {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 15px;
}

.iw-label {
    display: block;
    color: #8491a3;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.5px;
}

.iw-progress-count {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 7px;
    color: #8491a3;
    font-size: 12px;
}

.iw-progress-count strong {
    color: #26384d;
    font-size: 17px;
    font-weight: 700;
}

.iw-progress-percentage {
    color: #1769c2;
    font-size: 25px;
    font-weight: 700;
    line-height: 1;
}

.iw-progress-track {
    height: 7px;
    margin-top: 17px;
    overflow: hidden;
    border-radius: 10px;
    background: #edf1f5;
}

.iw-progress-fill {
    width: 0;
    height: 100%;
    border-radius: inherit;
    background: #2878c7;
    transition: width 0.4s ease;
}

.iw-progress-footer {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin-top: 9px;
    color: #94a0af;
    font-size: 10px;
}


/* Current stage */

.iw-current-stage {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 20px 26px;
    padding: 15px 17px;
    border: 1px solid #dce8f5;
    border-radius: 8px;
    background: #f7faff;
}

.iw-current-indicator {
    width: 9px;
    height: 9px;
    flex-shrink: 0;
    border-radius: 50%;
    background: #2878c7;
}

.iw-current-indicator.is-completed {
    background: #23834e;
}

.iw-current-content {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.iw-current-content strong {
    color: #26384d;
    font-size: 13px;
    font-weight: 700;
}

.iw-current-count {
    flex-shrink: 0;
    color: #2878c7;
    font-size: 11px;
    font-weight: 700;
}

.iw-current-count.is-completed {
    color: #23834e;
}


/* Stage section */

.iw-stage-section {
    padding: 8px 26px 25px;
}

.iw-section-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    margin-bottom: 14px;
}

.iw-section-heading h6 {
    margin: 0;
    color: #26384d;
    font-size: 13px;
    font-weight: 700;
}

.iw-section-heading p {
    margin: 5px 0 0;
    color: #94a0af;
    font-size: 11px;
}

.iw-section-heading > span {
    flex-shrink: 0;
    color: #8491a3;
    font-size: 10px;
}


/* Stage accordion */

.iw-stage-list {
    display: flex;
    flex-direction: column;
    gap: 9px;
}

.iw-stage {
    overflow: hidden;
    border: 1px solid #e7ebf0;
    border-radius: 8px;
    background: #ffffff;
}

.iw-stage.is-active {
    border-color: #b9d4f0;
}

.iw-stage-summary {
    display: flex;
    align-items: center;
    gap: 13px;
    min-height: 70px;
    padding: 13px 16px;
    cursor: pointer;
    list-style: none;
}

.iw-stage-summary::-webkit-details-marker {
    display: none;
}

.iw-stage-summary::marker {
    content: "";
}

.iw-stage-summary:hover {
    background: #fafbfd;
}

.iw-stage.is-active > .iw-stage-summary {
    background: #f8fbff;
}

.iw-stage-number {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    border: 1px solid #e2e8ef;
    border-radius: 7px;
    background: #f7f8fa;
    color: #8491a3;
    font-size: 11px;
    font-weight: 700;
}

.iw-stage.is-active .iw-stage-number {
    border-color: #c9def4;
    background: #eaf3fd;
    color: #1769c2;
}

.iw-stage.is-completed .iw-stage-number {
    border-color: #d6eadc;
    background: #f0f8f2;
    color: #23834e;
}

.iw-checkmark {
    font-size: 15px;
    font-weight: 700;
}

.iw-stage-info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
}

.iw-stage-info strong {
    color: #334155;
    font-size: 12px;
    font-weight: 700;
}

.iw-stage.is-active .iw-stage-info strong {
    color: #1769c2;
}

.iw-stage-info > span {
    color: #94a0af;
    font-size: 10px;
}

.iw-stage-status {
    flex-shrink: 0;
}

.iw-status-text {
    font-size: 10px;
    font-weight: 700;
}

.iw-status-text.is-completed {
    color: #23834e;
}

.iw-status-text.is-active {
    color: #1769c2;
}

.iw-status-text.is-pending {
    color: #94a0af;
}


/* Chevron */

.iw-chevron {
    position: relative;
    width: 8px;
    height: 8px;
    flex-shrink: 0;
    margin: 0 3px 4px 8px;
    transform: rotate(45deg);
    border-right: 1.5px solid #94a0af;
    border-bottom: 1.5px solid #94a0af;
    transition: transform 0.2s ease;
}

.iw-stage[open] .iw-chevron {
    margin-bottom: -4px;
    transform: rotate(225deg);
}


/* Stage content */

.iw-stage-content {
    padding: 5px 17px 15px;
    border-top: 1px solid #edf0f4;
}

.iw-empty {
    padding: 18px 0;
    color: #94a0af;
    font-size: 11px;
}


/* Document rows */

.iw-document {
    padding: 14px 0;
    border-bottom: 1px solid #edf0f4;
}

.iw-document:last-child {
    border-bottom: 0;
}

.iw-document-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
}

.iw-document-info {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
}

.iw-document-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 23px;
    height: 23px;
    flex-shrink: 0;
    border-radius: 50%;
    font-size: 12px;
    font-weight: 700;
}

.iw-document-indicator.is-complete {
    background: #edf8f1;
    color: #23834e;
}

.iw-document-indicator.is-incomplete {
    background: #f1f3f6;
    color: #94a0af;
}

.iw-document-info > div {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.iw-document-info strong {
    color: #475569;
    font-size: 11px;
    font-weight: 600;
    overflow-wrap: anywhere;
}

.iw-document-info small {
    color: #94a0af;
    font-size: 10px;
}

.iw-document-status {
    flex-shrink: 0;
    text-align: right;
}

.iw-document-status span {
    font-size: 10px;
    font-weight: 600;
}

.iw-document-status .is-complete {
    color: #23834e;
}

.iw-document-status .is-incomplete {
    color: #c47b36;
}

.iw-document-status .is-optional {
    color: #94a0af;
}


/* Uploaded files */

.iw-file-list {
    margin: 11px 0 0 33px;
    padding-left: 12px;
    border-left: 2px solid #edf0f4;
}

.iw-file {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 0;
}

.iw-file + .iw-file {
    border-top: 1px solid #f0f2f5;
}

.iw-file-info {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
}

.iw-file-symbol {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 31px;
    height: 31px;
    flex-shrink: 0;
    border: 1px solid #e6ebf1;
    border-radius: 6px;
    background: #fafbfd;
    color: #8491a3;
    font-size: 8px;
    font-weight: 700;
}

.iw-file-info > div {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.iw-file-info strong {
    color: #475569;
    font-size: 10px;
    font-weight: 600;
    overflow-wrap: anywhere;
}

.iw-file-info small {
    color: #94a0af;
    font-size: 9px;
}

.iw-file-link {
    flex-shrink: 0;
    padding: 5px 10px;
    border: 1px solid #dce5ef;
    border-radius: 5px;
    color: #1769c2;
    font-size: 10px;
    font-weight: 600;
    text-decoration: none;
}

.iw-file-link:hover {
    border-color: #1769c2;
    background: #f5f9ff;
    color: #075db8;
    text-decoration: none;
}


/* Other documents */

.iw-other-documents {
    padding: 0 26px 24px;
}


/* Keyboard accessibility */

.iw-stage-summary:focus-visible {
    outline: 2px solid #2878c7;
    outline-offset: -3px;
}


/* Responsive */

@media (max-width: 767px) {

    .iw-header {
        padding: 20px;
    }

    .iw-progress-section {
        padding: 20px;
    }

    .iw-current-stage {
        margin: 16px 20px;
        padding: 13px;
    }

    .iw-stage-section {
        padding: 8px 20px 20px;
    }

    .iw-other-documents {
        padding: 0 20px 20px;
    }

    .iw-stage-summary {
        gap: 10px;
        padding: 12px;
    }

    .iw-stage-status {
        font-size: 9px;
    }

    .iw-stage-info strong {
        font-size: 11px;
    }

    .iw-stage-info > span {
        font-size: 9px;
    }

    .iw-stage-content {
        padding-right: 12px;
        padding-left: 12px;
    }
}


@media (max-width: 480px) {

    .iw-header {
        flex-direction: column;
        gap: 12px;
    }

    .iw-progress-percentage {
        font-size: 22px;
    }

    .iw-progress-footer {
        font-size: 9px;
    }

    .iw-current-stage {
        align-items: flex-start;
        flex-wrap: wrap;
    }

    .iw-current-count {
        width: 100%;
        padding-left: 21px;
    }

    .iw-stage-summary {
        flex-wrap: wrap;
    }

    .iw-stage-info {
        flex-basis: calc(100% - 65px);
    }

    .iw-stage-status {
        margin-left: 44px;
    }

    .iw-chevron {
        margin-left: auto;
    }

    .iw-document-row {
        align-items: flex-start;
        flex-direction: column;
        gap: 8px;
    }

    .iw-document-status {
        padding-left: 33px;
        text-align: left;
    }

    .iw-file-list {
        margin-left: 15px;
    }

    .iw-file {
        align-items: flex-start;
    }

}






<script>
    document.addEventListener("DOMContentLoaded", function () {
        document.querySelectorAll("[data-progress-value]").forEach(function (bar) {
            const value = Number(bar.dataset.progressValue);

            const progress = Number.isFinite(value)
                ? Math.min(100, Math.max(0, value))
                : 0;

            bar.style.width = progress + "%";
        });
    });
</script>
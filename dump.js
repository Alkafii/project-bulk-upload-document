
<!-- WORKFLOW ACCORDION -->
<div class="workflow-accordion">

    <% workflowProgress.stages.forEach((stage, index) => { %>

        <details
            class="workflow-accordion-item <%= stage.status === 'COMPLETED' ? 'is-completed' : stage.status === 'IN_PROGRESS' ? 'is-active' : 'is-pending' %>"
            <%= stage.status === 'IN_PROGRESS' || (workflowProgress.isCompleted && index === workflowProgress.stages.length - 1) ? 'open' : '' %>
        >

            <!-- ACCORDION HEADER -->
            <summary class="workflow-accordion-header">

                <div class="workflow-accordion-number">

                    <% if (stage.status === 'COMPLETED') { %>
                        <i class="fas fa-check"></i>
                    <% } else { %>
                        <%= index + 1 %>
                    <% } %>

                </div>

                <div class="workflow-accordion-information">

                    <strong>
                        <%= stage.name %>
                    </strong>

                    <small>
                        <%= stage.completedRequired %>
                        dari
                        <%= stage.totalRequired %>
                        dokumen wajib terpenuhi
                    </small>

                </div>

                <div class="workflow-accordion-status">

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

                <div class="workflow-accordion-chevron">
                    <i class="fas fa-chevron-down"></i>
                </div>

            </summary>


            <!-- ACCORDION CONTENT -->
            <div class="workflow-accordion-content">

                <% if (stage.documents.length === 0) { %>

                    <div class="workflow-empty">
                        Belum ada jenis dokumen pada tahapan ini.
                    </div>

                <% } else { %>

                    <% stage.documents.forEach((document) => { %>

                        <div class="workflow-checklist-item">

                            <!-- DOCUMENT INFORMATION -->
                            <div class="workflow-checklist-main">

                                <div class="workflow-checklist-icon <%= document.isComplete ? 'is-complete' : 'is-missing' %>">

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


                            <!-- DOCUMENT STATUS -->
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
                                                    ).toFixed(2) %>
                                                    MB
                                                </small>

                                                <a
                                                    href="/view_file?documentId=<%= file.id %>"
                                                    target="_blank"
                                                    class="workflow-file-view"
                                                >
                                                    <i class="fas fa-eye mr-1"></i>
                                                    View Document
                                                </a>

                                            </div>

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
<!-- END WORKFLOW ACCORDION -->








/* =========================================
   READ DATA - WORKFLOW ACCORDION
========================================= */

.workflow-accordion {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 26px;
}

/* Accordion container */

.workflow-accordion-item {
    overflow: hidden;
    border: 1px solid #e5eaf1;
    border-radius: 11px;
    background: #ffffff;
    transition:
        border-color 0.2s ease,
        box-shadow 0.2s ease;
}

.workflow-accordion-item:hover {
    border-color: #cbd9e9;
}

/* Active stage */

.workflow-accordion-item.is-active {
    border-color: #b9d7fa;
    box-shadow: 0 3px 12px rgba(8, 123, 250, 0.07);
}

/* Completed stage */

.workflow-accordion-item.is-completed
.workflow-accordion-number {
    background: #e7f8ed;
    color: #16834a;
}

/* Pending stage */

.workflow-accordion-item.is-pending
.workflow-accordion-number {
    background: #f1f4f8;
    color: #94a3b8;
}

/* Accordion header */

.workflow-accordion-header {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 76px;
    padding: 15px 19px;
    cursor: pointer;
    list-style: none;
    background: #ffffff;
}

.workflow-accordion-header::-webkit-details-marker {
    display: none;
}

.workflow-accordion-header::marker {
    content: "";
}

.workflow-accordion-header:hover {
    background: #fafcff;
}

.workflow-accordion-item.is-active
.workflow-accordion-header {
    background: #f7faff;
}

/* Number indicator */

.workflow-accordion-number {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    border-radius: 10px;
    background: #eaf3ff;
    color: #1769c2;
    font-size: 13px;
    font-weight: 800;
}

/* Stage information */

.workflow-accordion-information {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
}

.workflow-accordion-information strong {
    color: #26384d;
    font-size: 13px;
    font-weight: 700;
}

.workflow-accordion-item.is-active
.workflow-accordion-information strong {
    color: #075db8;
}

.workflow-accordion-information small {
    margin-top: 4px;
    color: #94a3b8;
    font-size: 11px;
}

/* Status */

.workflow-accordion-status {
    flex-shrink: 0;
}

.workflow-accordion-status .workflow-status {
    padding: 6px 11px;
    font-size: 10px;
}

.workflow-status.pending {
    background: #f1f5f9;
    color: #64748b;
}

/* Chevron */

.workflow-accordion-chevron {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    border-radius: 7px;
    background: #f1f5f9;
    color: #64748b;
    font-size: 10px;
    transition:
        transform 0.2s ease,
        background 0.2s ease;
}

.workflow-accordion-item[open]
.workflow-accordion-chevron {
    transform: rotate(180deg);
    background: #eaf3ff;
    color: #1769c2;
}

/* Accordion content */

.workflow-accordion-content {
    padding: 5px 18px 16px;
    border-top: 1px solid #edf1f6;
    background: #ffffff;
}

.workflow-accordion-item.is-active
.workflow-accordion-content {
    background: #fbfdff;
}

/* Document checklist */

.workflow-accordion-content .workflow-checklist-item {
    padding: 15px 3px;
}

.workflow-accordion-content
.workflow-checklist-item:last-child {
    border-bottom: 0;
}

/* Uploaded files */

.workflow-accordion-content
.workflow-checklist-files {
    margin-top: 5px;
}

/* Empty state */

.workflow-accordion-content .workflow-empty {
    padding: 20px 5px;
}

/* Focus accessibility */

.workflow-accordion-header:focus {
    outline: none;
}

.workflow-accordion-header:focus-visible {
    outline: 2px solid #087bfa;
    outline-offset: -3px;
    border-radius: 8px;
}

/* Responsive */

@media (max-width: 767px) {

    .workflow-accordion {
        gap: 10px;
        margin-top: 20px;
    }

    .workflow-accordion-header {
        gap: 10px;
        min-height: 70px;
        padding: 13px;
    }

    .workflow-accordion-number {
        width: 32px;
        height: 32px;
        border-radius: 8px;
        font-size: 12px;
    }

    .workflow-accordion-information strong {
        font-size: 12px;
    }

    .workflow-accordion-information small {
        font-size: 10px;
    }

    .workflow-accordion-status .workflow-status {
        padding: 5px 7px;
        font-size: 9px;
    }

    .workflow-accordion-chevron {
        width: 24px;
        height: 24px;
    }

    .workflow-accordion-content {
        padding: 5px 12px 12px;
    }
}

@media (max-width: 480px) {

    .workflow-accordion-header {
        flex-wrap: wrap;
    }

    .workflow-accordion-information {
        flex-basis: calc(100% - 100px);
    }

    .workflow-accordion-status {
        margin-left: 42px;
    }

    .workflow-accordion-chevron {
        margin-left: auto;
    }

}

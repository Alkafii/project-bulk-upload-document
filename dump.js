
<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <title>Detail Integration Documents</title>

    <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css"
    >

    <link rel="stylesheet" href="/style/style.css">
</head>

<body class="bg-light">

    <div class="d-flex w-100 upload-page" style="min-height: 100vh;">

        <%- include('./partials/sidebar.ejs') %>

        <main class="flex-fill p-5 overflow-auto">

            <div class="container-fluid px-0 upload-container">

                <!-- PAGE HEADER -->
                <div class="page-heading">

                    <div>
                        <span class="page-eyebrow">
                            DOCUMENT MANAGEMENT
                        </span>

                        <h1 class="page-title">
                            Integration Documents
                        </h1>

                        <p class="page-subtitle mb-0">
                            View and manage documents for this integration.
                        </p>
                    </div>

                    <div class="page-heading-actions">

                        <% if (totalDocuments > 0) { %>

                            <a
                                href="/download_zip?id=<%= integration.id %>"
                                class="btn btn-outline-primary"
                            >
                                <i class="fas fa-file-archive mr-1"></i>
                                Download ZIP
                            </a>

                        <% } else { %>

                            <button
                                type="button"
                                class="btn btn-outline-secondary"
                                disabled
                            >
                                Download ZIP
                            </button>

                        <% } %>

                        <a
                            class="btn btn-primary px-4"
                            href="/update_data?id=<%= integration.id %>"
                        >
                            Edit
                        </a>

                    </div>

                </div>


                <!-- ALERTS -->
                <%- include('./partials/alerts.ejs') %>


                <!-- INTEGRATION INFORMATION -->
                <div class="card border-0 shadow-sm mb-4">

                    <div class="card-body p-4 upload-card-body">

                        <div class="row">

                            <div class="col-md-3 mb-3 mb-md-0">

                                <small class="text-muted">
                                    Partner
                                </small>

                                <div class="font-weight-bold">
                                    <%= integration.name %>
                                </div>

                            </div>

                            <div class="col-md-3 mb-3 mb-md-0">

                                <small class="text-muted">
                                    API Name
                                </small>

                                <div class="font-weight-bold">
                                    <%= integration.api_name %>
                                </div>

                            </div>

                            <div class="col-md-3 mb-3 mb-md-0">

                                <small class="text-muted">
                                    Total
                                </small>

                                <div class="font-weight-bold blue-muted">
                                    <%= totalDocuments %> Documents
                                </div>

                            </div>

                            <div class="col-md-3">

                                <small class="text-muted">
                                    Total Size
                                </small>

                                <div class="font-weight-bold blue-muted">
                                    <%= totalSize %> MB
                                </div>

                            </div>

                        </div>

                    </div>

                </div>


                <!-- ===================================== -->
                <!-- WORKFLOW INTEGRATION -->
                <!-- ===================================== -->

                <% if (workflowProgress) { %>

                    <div class="card border-0 shadow-sm mb-4 workflow-overview-card">

                        <!-- WORKFLOW HEADER -->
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


                        <!-- WORKFLOW BODY -->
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
                                        data-progress-value="<%= workflowProgress.overallPercent %>"
                                        aria-valuenow="<%= workflowProgress.overallPercent %>"
                                        aria-valuemin="0"
                                        aria-valuemax="100"
                                    ></div>

                                </div>

                            </div>


                            <!-- CURRENT STAGE -->
                            <% if (workflowProgress.activeStage) { %>

                                <div class="workflow-current-banner">

                                    <div class="workflow-current-icon">
                                        <i class="fas fa-flag"></i>
                                    </div>

                                    <div>

                                        <small>
                                            TAHAPAN SAAT INI
                                        </small>

                                        <strong>
                                            <%= workflowProgress.activeStage.name %>
                                        </strong>

                                    </div>

                                </div>

                            <% } else { %>

                                <div class="workflow-finished-banner">

                                    <i class="fas fa-check-circle"></i>

                                    <div>

                                        <strong>
                                            Seluruh tahapan telah selesai
                                        </strong>

                                        <small>
                                            Semua dokumen wajib telah terpenuhi.
                                        </small>

                                    </div>

                                </div>

                            <% } %>


                            <!-- WORKFLOW STEPS -->
                            <div class="workflow-step-list">

                                <% workflowProgress.stages.forEach((stage, index) => { %>

                                    <div class="workflow-step <%= stage.status === 'COMPLETED' ? 'is-completed' : stage.status === 'IN_PROGRESS' ? 'is-active' : 'is-pending' %>">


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


                                                <!-- STAGE STATUS -->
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

                                        </div>

                                    </div>

                                <% }) %>

                            </div>


                            <!-- UNASSIGNED DOCUMENTS -->
                            <% if (unassignedDocumentsHTML) { %>

                                <%- unassignedDocumentsHTML %>

                            <% } %>


                        </div>
                        <!-- END WORKFLOW BODY -->

                    </div>
                    <!-- END WORKFLOW CARD -->


                <% } else { %>


                    <!-- ===================================== -->
                    <!-- LEGACY INTEGRATION DOCUMENTS -->
                    <!-- ===================================== -->

                    <div class="card border-0 shadow-sm mb-4">

                        <div class="card-header bg-white border-0 px-4 pt-4">

                            <h5 class="workflow-heading mb-1">
                                Integration Documents
                            </h5>

                            <p class="workflow-description mb-0">
                                Daftar dokumen yang tersimpan pada integrasi ini.
                            </p>

                        </div>


                        <div class="card-body p-4">

                            <% if (unassignedDocumentsHTML) { %>

                                <%- unassignedDocumentsHTML %>

                            <% } else { %>

                                <div class="text-center text-muted py-5">

                                    <i class="fas fa-folder-open mb-3 fa-2x"></i>

                                    <p class="mb-0">
                                        Belum ada dokumen yang diunggah.
                                    </p>

                                </div>

                            <% } %>

                        </div>

                    </div>


                <% } %>


            </div>

        </main>

    </div>


    <!-- PROGRESS BAR SCRIPT -->
    <script>
        document.addEventListener("DOMContentLoaded", function () {

            const progressBars = document.querySelectorAll(
                "[data-progress-value]"
            );

            progressBars.forEach(function (progressBar) {

                const rawValue = Number(
                    progressBar.dataset.progressValue
                );

                const progressValue = Number.isFinite(rawValue)
                    ? Math.min(100, Math.max(0, rawValue))
                    : 0;

                progressBar.style.width = progressValue + "%";

            });

        });
    </script>

</body>
</html>

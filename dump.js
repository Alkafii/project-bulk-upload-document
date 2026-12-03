
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Upload Documents | Document Hub</title>

    <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/css/bootstrap.min.css"
        integrity="sha384-Vkoo8x+2poT5h5V8Q5a5V5f5f5f5f5f5f5f5f5f5f5f5f5f5f5f5f5f5f5f5f5f5"
        crossorigin="anonymous"
    >

    <link rel="stylesheet" href="/style/style.css">
</head>

<body class="bg-light">

    <div class="d-flex upload-page">

        <%- include('./partials/sidebar.ejs') %>

        <main class="app-main flex-fill">
            <div class="upload-container">

                <!-- PAGE HEADER -->
                <div class="upload-page-header">
                    <div>
                        <span class="page-eyebrow">DOCUMENT MANAGEMENT</span>

                        <h1 class="page-title">
                            Upload Documents
                        </h1>

                        <p class="page-subtitle">
                            Add a new integration and upload its supporting documents.
                        </p>
                    </div>

                    <a href="/" class="upload-back-link">
                        <span aria-hidden="true">←</span>
                        Back to Dashboard
                    </a>
                </div>

                <!-- ALERT -->
                <div id="flashContainer">
                    <%- include('./partials/alerts.ejs') %>
                </div>

                <!-- UPLOAD FORM -->
                <form
                    id="uploadForm"
                    action="/upload"
                    method="POST"
                    enctype="multipart/form-data"
                    class="upload-form-card"
                    data-allowed-extensions='<%= JSON.stringify(allowedExtensions.map(ext => ext.slice(1))) %>'
                    data-max-file-size="<%= maxMB * 1024 * 1024 %>"
                    data-max-total-size="<%= maxTotalMB * 1024 * 1024 %>"
                    data-max-files="<%= maxFiles %>"
                    data-allowed-format-label="<%= allowedFormatLabel %>"
                    data-upload-messages='<%= JSON.stringify(uploadMessages) %>'
                >

                    <input type="hidden" name="_csrf" value="<%= csrfToken %>">

                    <!-- SECTION 1: INTEGRATION INFORMATION -->
                    <section class="upload-section">

                        <div class="upload-section-heading">
                            <div>
                                <h5>Integration Information</h5>
                                <p>Provide the partner and API details for this integration.</p>
                            </div>

                            <span class="upload-step">01</span>
                        </div>

                        <div class="upload-fields">

                            <div class="form-group">
                                <label for="institutionName">
                                    Partner Name
                                    <span class="text-danger">*</span>
                                </label>

                                <input
                                    type="text"
                                    class="form-control upload-input"
                                    id="institutionName"
                                    name="institutionName"
                                    maxlength="256"
                                    placeholder="e.g. Pemda Kota Bandung"
                                    autocomplete="organization"
                                    required
                                >

                                <small class="form-text text-muted">
                                    Enter the name of the partner institution.
                                </small>
                            </div>

                            <div class="form-group">
                                <label for="integrationType">
                                    API Name
                                    <span class="text-danger">*</span>
                                </label>

                                <%- include('./partials/dropdown.ejs') %>

                                <small class="form-text text-muted">
                                    Select the API used for this integration.
                                </small>
                            </div>

                        </div>

                    </section>

                    <div class="upload-section-divider"></div>

                    <!-- SECTION 2: DOCUMENTS -->
                    <section class="upload-section">

                        <div class="upload-section-heading">
                            <div>
                                <h5>Document List</h5>
                                <p>Select the documents you want to upload.</p>
                            </div>

                            <div class="upload-document-counter" id="fileCount" aria-live="polite">
                                0 Documents
                            </div>
                        </div>

                        <%- include('./partials/dropzone.ejs', {
                            dropzoneId: 'dropzone',
                            inputId: 'fileInput'
                        }) %>

                        <div id="fileList" class="upload-file-list"></div>

                        <%- include('./partials/document_list_item.ejs') %>

                    </section>

                    <!-- FOOTER ACTIONS -->
                    <div class="upload-form-footer">

                        <div class="upload-footer-note">
                            <span class="upload-footer-dot"></span>
                            Review your document names before uploading.
                        </div>

                        <div class="upload-actions">
                            <a href="/" class="btn upload-cancel-btn">
                                Cancel
                            </a>

                            <button
                                type="button"
                                class="btn btn-primary upload-submit-btn"
                                id="btnPreviewUpload"
                            >
                                Upload Documents
                                <span aria-hidden="true">→</span>
                            </button>
                        </div>

                    </div>

                </form>

            </div>
        </main>

    </div>

    <%- include('./partials/modal_review_documents.ejs') %>

    <script
        src="https://code.jquery.com/jquery-3.4.1.slim.min.js"
        integrity="sha384-J6qa4849blE2+poT4WnyKhv5vZF5SrPo0iEjwBvKU7imGFAV0wwj1yYfoRSJoZ+n"
        crossorigin="anonymous"
    ></script>

    <script
        src="https://cdn.jsdelivr.net/npm/popper.js@1.16.0/dist/umd/popper.min.js"
        integrity="sha384-Q6E9RHvbIyZFJoft+2mJbHaEWldlvI9IOY3n5zV9zzTtmI3UksdQRVvoxMfooAo"
        crossorigin="anonymous"
    ></script>

    <script
        src="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/js/bootstrap.min.js"
        integrity="sha384-wfSDF2E50Y2D1uUdjO3uMBJnjuUD4Ih7YwaYd1iqfktj0Uod8GCExl3Og8ifwB6"
        crossorigin="anonymous"
    ></script>

    <!-- PERTAHANKAN SCRIPT UPLOAD LAMA DI SINI -->

</body>
</html>









<a href="/upload" class="sidebar-link <%= currentPath === '/upload' ? 'active' : '' %>">









/* =========================================================
   UPLOAD PAGE - CLEAN & MINIMALIST
   ========================================================= */

.upload-page {
    min-height: 100vh;
    background: var(--background);
}

.upload-page .app-main {
    min-width: 0;
}

.upload-container {
    width: 100%;
    max-width: 1180px;
    margin: 0 auto;
}

/* Page heading */

.upload-page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    margin-bottom: 26px;
}

.upload-back-link {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 13px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--white);
    color: var(--text-muted);
    font-size: 12px;
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
}

.upload-back-link:hover {
    border-color: #b8d4ff;
    background: #f7faff;
    color: var(--primary);
    text-decoration: none;
}

/* Main form */

.upload-form-card {
    width: 100%;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--white);
    box-shadow: 0 3px 14px rgba(31, 45, 61, 0.045);
}

/* Sections */

.upload-section {
    padding: 25px 28px;
}

.upload-section-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 15px;
    margin-bottom: 22px;
}

.upload-section-heading h5 {
    margin: 0;
    color: var(--text-main);
    font-size: 15px;
    font-weight: 700;
}

.upload-section-heading p {
    margin: 6px 0 0;
    color: var(--text-muted);
    font-size: 12px;
}

.upload-step {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    border-radius: 8px;
    background: #edf4ff;
    color: var(--primary-dark);
    font-size: 11px;
    font-weight: 700;
}

.upload-section-divider {
    height: 1px;
    background: #edf0f5;
}

/* Form fields */

.upload-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 22px;
}

.upload-fields .form-group {
    min-width: 0;
    margin-bottom: 0;
}

.upload-fields label {
    display: block;
    margin-bottom: 8px;
    color: #475569;
    font-size: 12px;
    font-weight: 700;
}

.upload-input,
.upload-fields select.form-control {
    height: 43px;
    border: 1px solid #d7e1ee;
    border-radius: 8px;
    background: #fff;
    color: var(--text-main);
    font-size: 13px;
    box-shadow: none;
}

.upload-input::placeholder {
    color: #a0aabb;
}

.upload-input:focus,
.upload-fields select.form-control:focus {
    border-color: #80bdff;
    outline: 0;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.10);
}

.upload-fields .form-text {
    margin-top: 7px;
    font-size: 11px;
}

/* Document counter */

.upload-document-counter {
    padding: 6px 11px;
    border: 1px solid #dceaff;
    border-radius: 20px;
    background: #f0f6ff;
    color: var(--primary-dark);
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
}

/* Dropzone */

.upload-page .dropzone {
    display: flex;
    align-items: center;
    flex-direction: column;
    justify-content: center;
    min-height: 190px;
    padding: 28px 20px;
    border: 1.5px dashed #b8cce5;
    border-radius: 10px;
    background: #f8faff;
    color: var(--text-main);
    text-align: center;
    cursor: pointer;
    transition: border-color 0.2s ease, background 0.2s ease;
}

.upload-page .dropzone:hover,
.upload-page .dropzone.drag {
    border-color: var(--primary);
    background: #f0f6ff;
}

.upload-page .dropzone:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 3px;
}

.upload-page .dropzone .h4 {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 45px;
    height: 45px;
    margin-bottom: 13px !important;
    border-radius: 12px;
    background: #eaf3ff;
    color: var(--primary);
    font-size: 24px;
}

.upload-page .dropzone strong {
    color: #334155;
    font-size: 13px;
    font-weight: 700;
}

.upload-page .dropzone .text-muted {
    font-size: 11px;
}

.upload-page .dropzone .btn {
    margin-top: 5px;
    border-radius: 7px;
    font-size: 11px;
    font-weight: 600;
}

.upload-page .dropzone + .small {
    margin-top: 11px !important;
    color: #8290a3;
    font-size: 11px;
    line-height: 1.7;
}

/* Selected document list */

.upload-file-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 18px;
}

.upload-file-list:empty {
    display: none;
}

.upload-file-list .file-row {
    margin: 0;
    padding: 15px;
    border: 1px solid #e6ebf2;
    border-radius: 9px;
    background: #fff;
    transition: border-color 0.2s ease, background 0.2s ease;
}

.upload-file-list .file-row:hover {
    border-color: #c9dcf5;
    background: #fbfdff;
}

.upload-file-list .document-name-label {
    display: block;
    min-width: 130px;
    margin-top: 8px;
    color: #475569;
    font-size: 11px;
}

.upload-file-list .doc-name {
    height: 38px;
    border: 1px solid #d7e1ee;
    border-radius: 7px;
    font-size: 12px;
}

.upload-file-list .doc-name:focus {
    border-color: #80bdff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.10);
}

.upload-file-list .file-name {
    margin-top: 6px;
    color: #8a96a8;
    font-size: 10px;
    overflow-wrap: anywhere;
}

.upload-file-list .remove-file {
    margin-top: 2px;
    border-radius: 7px;
    font-size: 11px;
    font-weight: 600;
}

/* Form footer */

.upload-form-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 15px;
    padding: 18px 28px;
    border-top: 1px solid #edf0f5;
    background: #fcfdff;
}

.upload-footer-note {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #8793a5;
    font-size: 11px;
}

.upload-footer-dot {
    width: 7px;
    height: 7px;
    flex-shrink: 0;
    border-radius: 50%;
    background: #16a34a;
}

.upload-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 9px;
}

.upload-cancel-btn {
    padding: 9px 16px;
    border: 1px solid #e2e8f0;
    border-radius: 7px;
    background: #fff;
    color: #64748b;
    font-size: 12px;
    font-weight: 600;
}

.upload-cancel-btn:hover {
    background: #f1f5f9;
    color: #334155;
}

.upload-submit-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-height: 39px;
    padding: 8px 17px;
    border: 0;
    border-radius: 7px;
    background: var(--primary);
    box-shadow: 0 3px 8px rgba(0, 123, 255, 0.14);
    font-size: 12px;
    font-weight: 600;
}

.upload-submit-btn:hover {
    background: var(--primary-dark);
}

.upload-submit-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

/* Alert */

#flashContainer .alert {
    border: 1px solid transparent;
    border-radius: 8px;
    font-size: 12px;
}

/* Tablet */

@media (max-width: 768px) {
    .upload-page-header {
        align-items: flex-start;
    }

    .upload-section {
        padding: 22px;
    }

    .upload-form-footer {
        padding: 16px 22px;
    }

    .upload-fields {
        gap: 16px;
    }
}

/* Mobile */

@media (max-width: 576px) {
    .upload-page-header {
        flex-direction: column;
        gap: 13px;
    }

    .upload-back-link {
        align-self: flex-start;
    }

    .upload-section {
        padding: 18px 15px;
    }

    .upload-section-heading {
        margin-bottom: 17px;
    }

    .upload-fields {
        grid-template-columns: minmax(0, 1fr);
        gap: 18px;
    }

    .upload-page .dropzone {
        min-height: 170px;
        padding: 22px 12px;
    }

    .upload-file-list .file-row {
        padding: 12px;
    }

    .upload-file-list .document-row-content {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    .upload-file-list .document-row-content > .col-auto:first-child {
        flex: 1 1 100%;
        padding-right: 0;
    }

    .upload-file-list .document-row-content > .col {
        flex: 1 1 100%;
        min-width: 0;
    }

    .upload-file-list .document-row-content > .delete-btn-wrapper {
        flex: 1 1 100%;
        padding-left: 0;
        text-align: right;
    }

    .upload-file-list .document-name-label {
        margin-top: 0;
    }

    .upload-form-footer {
        align-items: stretch;
        flex-direction: column;
        padding: 16px 15px;
    }

    .upload-footer-note {
        line-height: 1.5;
    }

    .upload-actions {
        width: 100%;
    }

    .upload-actions .btn {
        flex: 1;
    }
}


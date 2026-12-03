:root {
    --primary: #087bfa;
    --primary-dark: #1769c2;
    --navy: #172033;
    --text-main: #25364b;
    --text-muted: #64748b;
    --border: #e5eaf1;
    --background: #f5f7fb;
    --white: #ffffff;

    --sidebar-text: #cbd5e1;
    --sidebar-muted: #94a3b8;
    --sidebar-border: #334155;
}

*,
*::before,
*::after {
    box-sizing: border-box;
}

html {
    min-height: 100%;
}

body {
    margin: 0;
    min-height: 100vh;
    background: var(--background);
    color: var(--text-main);
    font-family: Arial, Helvetica, sans-serif;
    font-size: 14px;
}

button,
input,
select,
textarea {
    font: inherit;
}

a {
    transition: color 0.15s ease, background-color 0.15s ease;
}

.table tbody tr[hidden] {
    display: none !important;
}

input[type="search"]::-webkit-search-decoration,
input[type="search"]::-webkit-search-cancel-button,
input[type="search"]::-webkit-search-results-button,
input[type="search"]::-webkit-search-results-decoration {
    -webkit-appearance: none;
    display: none;
}

.upload-page {
    display: flex;
    align-items: stretch;
    width: 100%;
    min-height: 100vh;
}

.d-flex.w-100[style*="min-height: 100vh"] {
    height: 100vh;
    min-height: 0 !important;
    overflow: hidden;
}

.d-flex.w-100[style*="min-height: 100vh"] > .flex-fill {
    min-width: 0;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior-y: contain;
}

.d-flex.w-100[style*="min-height: 100vh"] > .flex-fill.p-5 {
    padding: 32px !important;
}

.page-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 22px;
    margin-bottom: 24px;
}

.page-heading-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 10px;
}

.page-eyebrow {
    display: block;
    margin-bottom: 7px;
    color: #7b8ba3;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1.25px;
}

.page-title {
    margin: 0;
    color: #1e293b;
    font-size: 25px;
    font-weight: 700;
}

.page-subtitle {
    margin-top: 7px;
    color: #7b8798;
    font-size: 13px;
}

.add-document-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 42px;
    padding: 0 17px;
    border-radius: 8px;
    background: var(--primary);
    box-shadow: 0 4px 10px rgba(0, 123, 255, 0.16);
    font-size: 13px;
    font-weight: 600;
}

.dashboard-search {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px 16px;
}

.dashboard-search-input-wrap {
    position: relative;
    width: 100%;
    max-width: 420px;
}

.dashboard-search-icon {
    position: absolute;
    top: 50%;
    left: 14px;
    transform: translateY(-53%);
    color: var(--text-muted);
    font-size: 22px;
    line-height: 1;
    pointer-events: none;
}

.dashboard-search-input {
    height: 44px;
    padding: 9px 42px;
    border: 1px solid #d7e1ee;
    border-radius: 9px;
    background: var(--white);
    color: var(--text-main);
    font-size: 14px;
    box-shadow: 0 2px 6px rgba(23, 32, 51, 0.03);
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.dashboard-search-input::placeholder {
    color: #94a3b8;
}

.dashboard-search-input:focus {
    border-color: #80bdff;
    outline: 0;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.12);
}

.dashboard-search-clear {
    position: absolute;
    top: 50%;
    right: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 27px;
    height: 27px;
    padding: 0;
    transform: translateY(-50%);
    border: 0;
    border-radius: 50%;
    background: #eef3f9;
    color: var(--text-muted);
    cursor: pointer;
    font-size: 20px;
    line-height: 1;
}

.dashboard-search-clear:hover {
    background: #dbeafe;
    color: #1d4ed8;
}

.dashboard-search-clear[hidden] {
    display: none !important;
}

.integration-toolbar {
    width: 100%;
    margin-bottom: 18px;
    padding: 18px 20px 14px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--white);
    box-shadow: 0 2px 8px rgba(23, 32, 51, 0.03);
}

.integration-toolbar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
}

.integration-toolbar-header h6 {
    color: var(--text-main);
    font-size: 14px;
}

.integration-toolbar-header small {
    font-size: 12px;
}

.integration-reset-btn {
    border: 1px solid #e2e8f0;
    border-radius: 7px;
    background: var(--white);
    color: var(--text-muted);
    font-size: 12px;
    transition: all 0.2s ease;
}

.integration-reset-btn:hover {
    border-color: #b8d4ff;
    background: #f0f6ff;
    color: var(--primary);
}

.integration-filter-row {
    display: flex;
    align-items: flex-end;
    gap: 14px;
}

.integration-search-column {
    flex: 1 1 420px;
    min-width: 180px;
}

.integration-api-column {
    flex: 0 1 220px;
    min-width: 160px;
}

.integration-user-column {
    flex: 0 1 190px;
    min-width: 150px;
}

.filter-label {
    display: block;
    margin-bottom: 6px;
    color: var(--text-muted);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.45px;
    text-transform: uppercase;
}

.integration-filter-control,
.integration-user-column .form-control {
    height: 42px;
    border: 1px solid #d7e1ee;
    border-radius: 8px;
    background: var(--white);
    color: var(--text-main);
    font-size: 13px;
    box-shadow: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.integration-filter-control:focus,
.integration-user-column .form-control:focus {
    border-color: #80bdff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.10);
}

.integration-search-column .dashboard-search {
    margin: 0;
}

.integration-search-column .dashboard-search-input {
    height: 42px;
    border-radius: 8px;
    box-shadow: none;
}

.integration-filter-info {
    min-height: 17px;
    margin-top: 12px;
    color: var(--text-muted);
    font-size: 11px;
}

.integration-table-card {
    width: 100%;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--white);
    box-shadow: 0 3px 14px rgba(31, 45, 61, 0.045);
}

.integration-table-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 19px 22px;
    border-bottom: 1px solid #edf0f5;
}

.integration-table-heading {
    color: var(--text-main);
    font-size: 14px;
    font-weight: 700;
}

.integration-table-description {
    color: #8a96a8;
    font-size: 12px;
}

.integration-table-hint {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 6px 10px;
    border: 1px solid #e4edf8;
    border-radius: 20px;
    background: #f7faff;
    color: var(--text-muted);
    font-size: 11px;
    white-space: nowrap;
}

.integration-status-dot {
    width: 7px;
    height: 7px;
    flex-shrink: 0;
    border-radius: 50%;
    background: #16a34a;
}

.integration-table-scroll {
    width: 100%;
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
}

.integration-table {
    width: 100%;
    min-width: 1050px;
    margin-bottom: 0;
    border-collapse: separate;
    border-spacing: 0;
}

.integration-table thead th {
    padding: 14px 15px;
    border: 0;
    border-bottom: 1px solid #e8edf4;
    background: #f7f9fc;
    color: #738198;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.65px;
    text-transform: uppercase;
    white-space: nowrap;
    vertical-align: middle;
}

.integration-table tbody td {
    padding: 15px;
    border: 0;
    border-bottom: 1px solid #edf0f5;
    color: var(--text-muted);
    font-size: 12px;
    vertical-align: middle;
}

.integration-table tbody tr:last-child td {
    border-bottom: 0;
}

.integration-table tbody tr {
    transition: background-color 0.15s ease;
}

.integration-table tbody tr:hover td {
    background: #f8fbff;
}

.integration-table tbody td:nth-child(2) {
    color: var(--text-main);
    font-size: 13px;
    font-weight: 600;
}

.integration-table .column-number {
    width: 85px;
    min-width: 85px;
    padding-left: 22px;
}

.table-select-all,
.table-row-number {
    display: flex;
    align-items: center;
    gap: 12px;
}

.integration-table input[type="checkbox"] {
    width: 15px;
    height: 15px;
    margin: 0;
    accent-color: var(--primary);
    cursor: pointer;
    flex-shrink: 0;
}

.row-index {
    color: #94a3b8;
    font-size: 11px;
    font-weight: 600;
}

.partner-name {
    max-width: 230px;
    color: var(--text-main);
    font-size: 13px;
    font-weight: 700;
    overflow-wrap: anywhere;
}

.partner-caption {
    display: block;
    margin-top: 4px;
    color: #9aa5b5;
    font-size: 10px;
}

.api-name {
    color: #334155;
    font-size: 12px;
    font-weight: 600;
}

.api-type {
    display: inline-block;
    margin-top: 5px;
    color: #8a96a8;
    font-size: 10px;
}

.creator-label {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #526176;
    font-size: 11px;
    font-weight: 600;
}

.creator-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 27px;
    height: 27px;
    flex-shrink: 0;
    border-radius: 8px;
    background: #edf4ff;
    color: var(--primary-dark);
    font-size: 11px;
    font-weight: 700;
}

.table-date {
    color: #526176;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
}

.table-time {
    display: block;
    margin-top: 4px;
    color: #9aa5b5;
    font-size: 10px;
    white-space: nowrap;
}

.document-count {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 9px;
    border: 1px solid #dceaff;
    border-radius: 6px;
    background: #f0f6ff;
    color: var(--primary-dark);
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
}

.document-count span {
    font-weight: 500;
}

.file-size {
    color: #526176;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
}

.integration-table .size-cell {
    text-align: right;
}

.table-view-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-width: 76px;
    padding: 7px 11px;
    border: 1px solid #d5e5fa;
    border-radius: 7px;
    background: var(--white);
    color: var(--primary-dark);
    font-size: 11px;
    font-weight: 600;
    text-decoration: none;
    transition: all 0.18s ease;
}

.table-view-btn:hover {
    border-color: var(--primary);
    background: var(--primary);
    color: var(--white);
    text-decoration: none;
}

.sortable-header {
    cursor: pointer;
    user-select: none;
}

.sortable-header:hover {
    background: #edf4ff;
    color: var(--primary-dark);
}

.sortable-header:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: -3px;
}

.sort-icon {
    margin-left: 4px;
    color: #a0aec0;
    font-size: 10px;
}

.sortable-header:hover .sort-icon {
    color: var(--primary);
}

.integration-table-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding: 14px 20px;
    border-top: 1px solid #edf0f5;
    background: var(--white);
}

.table-info-text {
    color: #8a96a8;
    font-size: 11px;
}

#integrationPagination {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

#integrationPagination .page-link {
    min-width: 29px;
    padding: 5px 9px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--white);
    color: var(--text-muted);
    font-size: 11px;
    text-align: center;
}

#integrationPagination .page-item.active .page-link {
    border-color: var(--primary);
    background: var(--primary);
    color: var(--white);
}

#integrationPagination .page-item.disabled .page-link {
    color: #c0c8d3;
    cursor: not-allowed;
}

.empty-table-row td {
    padding: 0 !important;
}

.table-empty-state {
    padding: 55px 20px;
    text-align: center;
}

.empty-state-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    margin: 0 auto 15px;
    border-radius: 12px;
    background: #edf4ff;
    color: var(--primary);
    font-size: 22px;
}

.empty-state-title {
    color: #334155;
    font-size: 14px;
    font-weight: 700;
}

.table-empty-state p {
    margin: 6px 0 16px;
    color: #94a3b8;
    font-size: 12px;
}

.table-empty-state .btn {
    border-radius: 7px;
    font-size: 11px;
    font-weight: 600;
}

#apiSearch {
    min-width: 0;
}

#clearApiSearch[hidden] {
    display: none !important;
}

#apiPaginationInfo {
    line-height: 1.5;
}

#apiPagination {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

#apiPagination .page-link {
    min-width: 29px;
    padding: 5px 9px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--white);
    color: var(--text-muted);
    font-size: 11px;
    text-align: center;
}

#apiPagination .page-item.active .page-link {
    border-color: var(--primary);
    background: var(--primary);
    color: var(--white);
}

#apiPagination .page-item.disabled .page-link {
    color: #c0c8d3;
    cursor: not-allowed;
}

/* Upload documents */

.upload-card-body {
    padding: 24px;
}

.dropzone {
    padding: 25px;
    border: 2px dashed #9bb8df;
    border-radius: 10px;
    background: #f7faff;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s ease;
}

.dropzone:hover,
.dropzone.dragover {
    border-color: var(--primary);
    background: #eef5ff;
}

.dropzone .btn {
    pointer-events: none;
}

.doc-row,
.file-row {
    margin-bottom: 10px;
    padding: 14px;
    border: 1px solid #e2e8f0;
    border-radius: 9px;
    background: var(--white);
}

.file-row .file-name {
    color: var(--text-muted);
    font-size: 13px;
    word-break: break-all;
}

.file-row .document-name-label {
    display: inline-block;
    min-width: 110px;
    margin-top: 5px;
    font-size: 14px;
}

.file-row .delete-btn-wrapper {
    margin-top: 0;
}

.upload-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 10px;
}

.blue-muted {
    color: #1d4ed8;
}

#reviewModal .modal-content {
    display: flex;
    flex-direction: column;
    height: 680px;
    overflow: hidden;
    border: 0;
    border-radius: 16px;
    background: var(--white);
}

#reviewModal .modal-header {
    flex-shrink: 0;
    padding: 20px 24px;
    border-bottom: 1px solid #f1f5f9;
}

#reviewModal .modal-body {
    display: flex;
    flex-grow: 1;
    flex-direction: column;
    min-height: 0;
    padding: 24px;
    overflow: hidden;
}

#reviewModal .clean-summary-bar {
    flex-shrink: 0;
    margin-bottom: 24px;
    padding: 16px 24px;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    background: #f8fafc;
}

#reviewModal .clean-summary-bar .row {
    display: flex;
    align-items: flex-start;
    flex-wrap: wrap;
}

#reviewModal .summary-item {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
}

#reviewModal .summary-label {
    margin-bottom: 5px;
    color: var(--text-muted);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.8px;
    text-transform: uppercase;
}

#reviewModal .summary-value {
    color: #0f172a;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.4;
    overflow-wrap: anywhere;
}

#reviewModal .summary-value.stat-highlight {
    color: #1d4ed8;
}

#reviewModal .summary-col-divider {
    padding-bottom: 4px;
    border-right: 1px solid #e2e8f0;
}

#reviewModal .review-list-wrapper {
    flex-grow: 1;
    min-height: 0;
    margin-bottom: 0;
    overflow-y: auto;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    background: var(--white);
}

#reviewModal .review-list {
    margin-bottom: 0;
}

#reviewModal .review-item {
    display: flex;
    align-items: flex-start;
    padding: 12px 15px;
    border-bottom: 1px solid #edf0f4;
    background: var(--white);
}

#reviewModal .review-item:last-child {
    border-bottom: 0;
}

#reviewModal .review-number {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 27px;
    height: 27px;
    min-width: 27px;
    margin-right: 12px;
    border-radius: 7px;
    background: #edf4ff;
    color: var(--primary);
    font-size: 12px;
    font-weight: 700;
}

#reviewModal .review-document-name {
    color: #26364a;
    font-size: 14px;
    font-weight: 700;
    overflow-wrap: anywhere;
}

#reviewModal .review-file-name {
    margin-top: 3px;
    color: #718096;
    font-size: 12px;
    overflow-wrap: anywhere;
}

#reviewModal .review-item-meta {
    margin-top: 5px;
    color: #718096;
    font-size: 11px;
}

#reviewModal .review-type {
    display: inline-block;
    padding: 4px 8px;
    border-radius: 20px;
    background: #edf4ff;
    color: var(--primary);
    font-size: 10px;
    font-weight: 700;
    white-space: nowrap;
}

#reviewModal .review-type.replacement {
    background: #fff5e8;
    color: #b7791f;
}

#reviewModal .review-pagination {
    flex-shrink: 0;
    padding-top: 14px;
    padding-bottom: 2px;
}

#reviewModal .modal-footer {
    flex-shrink: 0;
    padding: 15px 24px;
    border-top: 1px solid #f1f5f9;
    background: var(--white);
}

@media (max-width: 768px) {
    .integration-filter-row {
        flex-wrap: wrap;
    }

    .integration-search-column {
        flex: 1 1 100%;
    }

    .integration-api-column,
    .integration-user-column {
        flex: 1 1 180px;
    }

    .integration-table-topbar {
        padding: 16px;
    }

    .integration-table-footer {
        align-items: flex-start;
        flex-direction: column;
        padding: 14px 16px;
    }

    #reviewModal .summary-col-divider {
        margin-bottom: 10px;
        padding-bottom: 10px;
        border-right: 0;
        border-bottom: 1px dashed #e2e8f0;
    }

    .file-row .document-row-content {
        gap: 10px;
    }
}

@media (max-width: 576px) {
    .page-heading {
        align-items: flex-start;
        flex-direction: column;
        gap: 14px;
    }

    .page-heading-actions {
        width: 100%;
        justify-content: flex-start;
    }

    .page-title {
        font-size: 21px;
    }

    .dashboard-search {
        align-items: stretch;
    }

    .dashboard-search-input-wrap {
        max-width: none;
    }

    .integration-toolbar {
        padding: 15px;
    }

    .integration-toolbar-header {
        align-items: flex-start;
    }

    .integration-toolbar-header h6 {
        font-size: 13px;
    }

    .integration-toolbar-header small {
        font-size: 11px;
    }

    .integration-reset-btn {
        flex-shrink: 0;
    }

    .integration-filter-row {
        gap: 12px;
    }

    .integration-search-column,
    .integration-api-column,
    .integration-user-column {
        flex: 1 1 100%;
        min-width: 0;
    }

    .integration-table-topbar {
        align-items: flex-start;
    }

    .integration-table-hint {
        font-size: 10px;
    }

    .integration-table-heading {
        font-size: 13px;
    }

    .integration-table-description {
        font-size: 11px;
    }

    #apiPaginationInfo {
        font-size: 11px;
    }

    .upload-card-body {
        padding: 16px;
    }

    .dropzone {
        padding: 18px 12px;
    }

    .file-row {
        padding: 12px;
    }

    .file-row .remove-file {
        flex-shrink: 0;
    }

    #reviewModal .modal-dialog {
        margin: 10px;
    }

    #reviewModal .modal-content {
        height: auto;
        max-height: 90vh;
    }

    #reviewModal .modal-header {
        padding: 16px;
    }

    #reviewModal .modal-body {
        padding: 16px;
    }

    #reviewModal .modal-footer {
        padding: 12px 16px;
    }

    #reviewModal .review-item {
        padding: 11px;
    }
}

.upload-page {
    background: var(--background);
}

.upload-container {
    width: 100%;
    max-width: none;
    margin: 0;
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

.api-create-card {
    width: 100%;
    border: 1px solid var(--border) !important;
    border-radius: 12px !important;
    background: var(--white);
    box-shadow: 0 3px 14px rgba(31, 45, 61, 0.045) !important;
}

.api-create-card .card-body {
    padding: 24px;
}

.api-form-label {
    display: block;
    margin-bottom: 8px;
    color: #475569;
    font-size: 12px;
    font-weight: 700;
}

.api-form-input {
    height: 42px;
    border: 1px solid #d7e1ee;
    border-radius: 8px;
    color: var(--text-main);
    font-size: 13px;
    box-shadow: none;
}

.api-form-input:focus {
    border-color: #80bdff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.10);
}

/* Registered API table */

.api-management-card {
    width: 100%;
    min-width: 0;
    overflow: hidden;
}

.api-management-search {
    padding: 18px 22px;
    border-bottom: 1px solid #edf0f5;
    background: var(--white);
}

.api-management-search .dashboard-search {
    max-width: 100%;
    margin: 0;
}

.api-management-table {
    width: 100%;
    min-width: 600px;
    table-layout: fixed;
}

.api-management-table .column-number {
    width: 85px;
    min-width: 85px;
    padding-left: 22px;
}

.api-management-table th:nth-child(2),
.api-management-table td:nth-child(2) {
    width: auto;
    overflow-wrap: anywhere;
}

.api-management-table td:nth-child(2) {
    color: var(--text-main);
    font-size: 13px;
    font-weight: 600;
}

.api-management-action-column {
    width: 180px;
    min-width: 180px;
    text-align: center;
}

.api-management-table tbody td:last-child {
    white-space: nowrap;
    text-align: center;
}

.api-management-table tbody td:last-child .btn {
    min-width: 58px;
    margin: 2px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
}

.api-management-table .api-row-number {
    color: #94a3b8;
    font-size: 11px;
    font-weight: 600;
}

.api-management-card .integration-table-footer {
    min-height: 58px;
}

/* Pagination */

#apiPaginationInfo {
    line-height: 1.5;
}

#apiPagination {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

#apiPagination .page-link {
    min-width: 29px;
    padding: 5px 9px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--white);
    color: var(--text-muted);
    font-size: 11px;
    text-align: center;
}

#apiPagination .page-item.active .page-link {
    border-color: var(--primary);
    background: var(--primary);
    color: var(--white);
}

#apiPagination .page-item.disabled .page-link {
    color: #c0c8d3;
    cursor: not-allowed;
}

/* Responsive */

@media (max-width: 768px) {
    .api-create-card .card-body {
        padding: 18px;
    }

    .api-management-search {
        padding: 16px;
    }

    .api-management-table .column-number {
        padding-left: 15px;
    }
}

@media (max-width: 576px) {
    .api-management-search {
        padding: 14px;
    }

    .api-management-table {
        min-width: 540px;
    }

    .api-management-action-column {
        width: 155px;
        min-width: 155px;
    }

    .api-management-table tbody td:last-child .btn {
        min-width: 48px;
        padding: 4px 6px;
        font-size: 11px;
    }
}

@media (min-width: 992px) {
    .upload-config-page > main.flex-fill.p-5 {
        padding-top: 24px !important;
        padding-bottom: 24px !important;
    }

    .upload-config-page .page-heading {
        margin-bottom: 18px;
    }

    .upload-config-page #uploadConfigForm > .card {
        margin-bottom: 14px !important;
    }

    .upload-config-page #uploadConfigForm > .card .card-body {
        padding: 18px !important;
    }

    .upload-config-page #uploadConfigForm hr {
        margin-top: 12px;
        margin-bottom: 12px;
    }

    .upload-config-page #uploadConfigForm .form-group {
        margin-bottom: 12px;
    }

    .upload-config-page #uploadConfigForm .alert {
        padding: 10px 14px;
    }

    .upload-config-page #uploadConfigForm .form-text {
        margin-top: 4px;
    }
}

/* Sidebar */

.app-sidebar {
    display: flex;
    flex: 0 0 260px;
    flex-direction: column;
    width: 260px;
    min-width: 260px;
    min-height: 100vh;
    box-sizing: border-box;
    position: sticky;
    top: 0;
    align-self: flex-start;
    padding: 48px 20px 28px;
    background: var(--navy);
    color: var(--white);
    border-right: 1px solid #26344d;
}

.sidebar-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 0 0 34px;
    padding: 4px 5px;
    color: var(--white);
    text-decoration: none;
}

.sidebar-brand:hover {
    color: var(--white);
    text-decoration: none;
}

.sidebar-brand-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    flex-shrink: 0;
    border-radius: 11px;
    background: var(--primary);
    color: var(--white);
    font-size: 20px;
    font-weight: 700;
}

.sidebar-brand-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.sidebar-brand-title {
    color: var(--white);
    font-size: 16px;
    font-weight: 700;
    line-height: 1.4;
}

.sidebar-brand-subtitle {
    margin-top: 2px;
    color: var(--sidebar-muted);
    font-size: 10px;
    font-weight: 500;
}

.sidebar-caption {
    margin: 0 0 10px;
    padding: 0 12px;
    color: var(--sidebar-muted);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
}

.sidebar-nav {
    margin: 0 0 24px;
    padding: 0;
    list-style: none;
}

.sidebar-nav li {
    margin-bottom: 5px;
}

.sidebar-link {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    padding: 10px 13px;
    border-radius: 8px;
    color: var(--sidebar-text);
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    transition: all 0.2s ease;
}

.sidebar-link:hover {
    background: #26344d;
    color: var(--white);
    text-decoration: none;
}

.sidebar-link.active {
    background: #263f60;
    color: var(--white);
    font-weight: 600;
}

.sidebar-link-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    flex-shrink: 0;
    color: var(--sidebar-muted);
    font-size: 18px;
    line-height: 1;
}

.sidebar-link.active .sidebar-link-icon {
    color: #60a5fa;
}

.sidebar-link-text {
    min-width: 0;
}

.sidebar-footer {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: auto;
    padding-top: 18px;
    border-top: 1px solid var(--sidebar-border);
}

.sidebar-user {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 11px;
    border: 1px solid var(--sidebar-border);
    border-radius: 9px;
    background: #26344d;
}

.user-avatar-wrap {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    border-radius: 9px;
    background: #edf5ff;
    color: var(--primary);
    font-size: 15px;
}

.user-meta {
    flex: 1;
    min-width: 0;
    margin: 0;
}

.sidebar-user-label {
    margin-bottom: 4px;
    color: var(--sidebar-muted);
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.7px;
}

.sidebar-user-name {
    overflow: hidden;
    color: var(--white);
    font-size: 12px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.sidebar-logout-btn {
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    padding: 11px 13px;
    border: 1px solid rgba(239, 68, 68, 0.2);
    border-radius: 8px;
    background: rgba(239, 68, 68, 0.08);
    color: #f87171;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    transition: all 0.18s ease;
}

.sidebar-logout-btn:hover {
    border-color: #fecaca;
    background: #fff1f1;
    color: #dc2626;
}

.sidebar-logout-btn:focus {
    outline: none;
}

.logout-icon {
    margin: 0;
    font-size: 17px;
    transition: transform 0.2s ease;
}

.sidebar-logout-btn:hover .logout-icon {
    transform: translateX(3px);
}

@media (max-width: 768px) {
    .app-sidebar {
        flex-basis: 200px;
        width: 200px;
        min-width: 200px;
        padding: 20px 12px;
    }

    .sidebar-brand-title {
        font-size: 14px;
    }
}

@media (max-width: 576px) {
    .app-sidebar {
        flex-basis: 150px;
        width: 150px;
        min-width: 150px;
        padding: 14px 8px;
    }

    .sidebar-brand {
        gap: 8px;
    }

    .sidebar-brand-icon {
        width: 34px;
        height: 34px;
    }

    .sidebar-brand-title {
        font-size: 12px;
    }

    .sidebar-brand-subtitle {
        font-size: 8px;
    }

    .sidebar-link {
        gap: 7px;
        padding: 10px 7px;
        font-size: 11px;
    }

    .sidebar-link-icon {
        width: 18px;
        font-size: 15px;
    }

    .sidebar-user {
        padding: 8px 6px;
    }

    .sidebar-user-name {
        font-size: 10px;
    }
}

button:focus-visible,
a:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
    outline: 2px solid rgba(8, 123, 250, 0.65);
    outline-offset: 2px;
}

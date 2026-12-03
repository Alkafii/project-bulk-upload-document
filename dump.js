
/* =========================================================
   1. GLOBAL
   ========================================================= */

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

.table tbody tr[hidden],
.api-table tbody tr[hidden] {
    display: none !important;
}

input[type="search"]::-webkit-search-decoration,
input[type="search"]::-webkit-search-cancel-button,
input[type="search"]::-webkit-search-results-button,
input[type="search"]::-webkit-search-results-decoration {
    -webkit-appearance: none;
    display: none;
}


/* =========================================================
   2. APPLICATION LAYOUT
   ========================================================= */

.app-layout,
.upload-page {
    display: flex;
    align-items: stretch;
    width: 100%;
    min-height: 100vh;
}

.app-main {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    padding: 38px 42px;
    background: var(--background);
}

.app-content {
    width: 100%;
    min-width: 0;
}

.upload-container {
    width: 100%;
    max-width: 1500px;
    margin: 0 auto;
}

/*
 * Dashboard index:
 * Struktur halaman saat ini menggunakan:
 * .d-flex.w-100[style*="min-height: 100vh"]
 *
 * Batasi tinggi layout pada viewport agar browser
 * tidak menampilkan scroll akibat tinggi wrapper.
 * Konten utama tetap dapat di-scroll bila diperlukan.
 */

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

/* Hindari padding dashboard terlalu besar */
.d-flex.w-100[style*="min-height: 100vh"] > .flex-fill.p-5 {
    padding: 32px !important;
}


/* =========================================================
   3. SIDEBAR
   ========================================================= */

.app-sidebar {
    display: flex;
    flex: 0 0 260px;
    flex-direction: column;
    width: 260px;
    min-width: 260px;
    min-height: 100vh;
    align-self: stretch;
    padding: 28px 20px;
    background: var(--navy);
    color: var(--white);
}

.sidebar-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 28px;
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
    border-radius: 10px;
    background: var(--primary);
    color: var(--white);
    font-size: 20px;
    font-weight: 700;
}

.sidebar-brand-title {
    margin: 0;
    color: var(--white);
    font-size: 18px;
    font-weight: 700;
}

.sidebar-caption {
    margin: 26px 0 12px;
    padding-left: 12px;
    color: var(--sidebar-muted);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
}

.sidebar-nav {
    margin: 0;
    padding: 0;
    list-style: none;
}

.sidebar-nav li {
    margin-bottom: 6px;
}

.sidebar-link {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border-radius: 8px;
    color: var(--sidebar-text);
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
}

.sidebar-link:hover,
.sidebar-link.active {
    background: #26344d;
    color: var(--white);
    text-decoration: none;
}

.sidebar-link-icon {
    width: 20px;
    flex-shrink: 0;
    text-align: center;
    font-size: 16px;
}

.sidebar-footer {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: auto;
    padding-top: 16px;
    border-top: 1px solid var(--sidebar-border);
}

.sidebar-user {
    display: flex;
    align-items: center;
    padding: 10px 12px;
    border: 1px solid rgba(255, 255, 255, 0.03);
    border-radius: 12px;
    background: rgba(51, 65, 85, 0.3);
}

.user-avatar-wrap {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.08);
    font-size: 14px;
}

.user-meta {
    flex: 1;
    min-width: 0;
    margin-left: 12px;
    overflow: hidden;
}

.sidebar-user-label {
    margin-bottom: 3px;
    color: var(--sidebar-muted);
    font-size: 10px;
    letter-spacing: 0.5px;
    line-height: 1;
    text-transform: uppercase;
}

.sidebar-user-name {
    overflow: hidden;
    color: var(--white);
    font-size: 13px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.sidebar-logout-btn {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 10px 14px;
    border: 1px solid rgba(239, 68, 68, 0.15);
    border-radius: 10px;
    background: rgba(239, 68, 68, 0.06);
    color: #f87171;
    cursor: pointer;
    font-size: 13px;
    font-weight: 500;
    text-align: left;
    transition: all 0.2s ease;
}

.sidebar-logout-btn:hover {
    border-color: #ef4444;
    background: #ef4444;
    color: var(--white);
    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.2);
}

.logout-icon {
    margin-right: 10px;
    font-size: 16px;
    transition: transform 0.2s ease;
}

.sidebar-logout-btn:hover .logout-icon {
    transform: translateX(3px);
}

.sidebar-logout-btn:focus {
    outline: none;
}


/* =========================================================
   4. PAGE HEADING
   ========================================================= */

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


/* =========================================================
   5. DASHBOARD SEARCH
   ========================================================= */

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

.dashboard-search-meta {
    min-height: 20px;
    font-size: 12px;
}


/* =========================================================
   6. INTEGRATION TOOLBAR AND FILTERS
   ========================================================= */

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


/* =========================================================
   7. INTEGRATION TABLE
   ========================================================= */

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


/* =========================================================
   8. API MANAGEMENT
   ========================================================= */

.api-card {
    display: block;
    width: 100%;
    min-width: 0;
    height: auto;
    overflow: visible;
}

.api-card-body {
    display: block;
    min-width: 0;
    padding: 24px;
    overflow: visible;
}

.api-search-wrapper {
    width: 100%;
    max-width: 100%;
}

#apiSearch {
    min-width: 0;
}

#clearApiSearch[hidden] {
    display: none !important;
}

.api-table-scroll {
    position: relative;
    width: 100%;
    max-width: 100%;
    overflow-x: auto;
    overflow-y: hidden;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    background: var(--white);
    -webkit-overflow-scrolling: touch;
}

.api-table {
    width: 100%;
    min-width: 600px;
    margin-bottom: 0;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: auto;
}

.api-table thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    padding: 15px 18px;
    border: 0;
    background: var(--primary);
    color: var(--white);
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    vertical-align: middle;
}

.api-table tbody td {
    padding: 15px 18px;
    border-top: 1px solid #edf0f4;
    font-size: 14px;
    line-height: 1.5;
    vertical-align: middle;
}

.api-table tbody tr:first-child td {
    border-top: 0;
}

.api-table tbody tr:hover {
    background: #f8fafc;
}

.api-number-column {
    width: 70px;
    min-width: 70px;
    text-align: center;
}

.api-table thead th:nth-child(2),
.api-table tbody td:nth-child(2) {
    min-width: 250px;
    overflow-wrap: anywhere;
    word-break: normal;
}

.api-action-column {
    width: 180px;
    min-width: 180px;
    text-align: center;
}

.api-table tbody td:last-child {
    white-space: nowrap;
    text-align: center;
}

.api-table tbody td:last-child .btn {
    min-width: 58px;
    margin: 2px;
}

#apiPagination {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
}

#apiPagination .page-link {
    border-radius: 5px;
    color: var(--primary);
    cursor: pointer;
}

#apiPagination .page-item.active .page-link {
    border-color: var(--primary);
    background: var(--primary);
    color: var(--white);
}

#apiPagination .page-item.disabled .page-link {
    color: #adb5bd;
    cursor: not-allowed;
}

#apiPaginationInfo {
    line-height: 1.5;
}


/* =========================================================
   9. UPLOAD DOCUMENT
   ========================================================= */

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


/* =========================================================
   10. READ DATA / DOCUMENT DETAIL
   ========================================================= */

.blue-muted {
    color: #1d4ed8;
}


/* =========================================================
   11. REVIEW MODAL
   ========================================================= */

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


/* =========================================================
   12. RESPONSIVE - TABLET
   ========================================================= */

@media (max-width: 768px) {
    .app-sidebar {
        flex-basis: 200px;
        width: 200px;
        min-width: 200px;
        padding: 20px 12px;
    }

    .app-main {
        padding: 24px 18px;
    }

    .api-card-body {
        padding: 18px;
    }

    .api-table thead th,
    .api-table tbody td {
        padding: 12px;
    }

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


/* =========================================================
   13. RESPONSIVE - MOBILE
   ========================================================= */

@media (max-width: 576px) {
    .app-sidebar {
        flex-basis: 150px;
        width: 150px;
        min-width: 150px;
        padding: 14px 8px;
    }

    .sidebar-brand-title {
        font-size: 14px;
    }

    .sidebar-link {
        gap: 8px;
        padding: 10px 7px;
        font-size: 12px;
    }

    .app-main {
        padding: 20px 12px;
    }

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

    .api-card-body {
        padding: 14px;
    }

    .api-table {
        min-width: 560px;
    }

    .api-table thead th,
    .api-table tbody td {
        padding: 11px 10px;
        font-size: 13px;
    }

    .api-action-column {
        width: 160px;
        min-width: 160px;
    }

    .api-table tbody td:last-child .btn {
        min-width: 48px;
        padding: 4px 6px;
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


/* =========================================================
   14. ACCESSIBILITY
   ========================================================= */

button:focus-visible,
a:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
    outline: 2px solid rgba(8, 123, 250, 0.65);
    outline-offset: 2px;
}

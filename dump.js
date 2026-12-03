<div class="page-heading">
    <div>
        <span class="page-eyebrow">DOCUMENT MANAGEMENT</span>
        <h1 class="page-title">Integration Documents</h1>
        <p class="page-subtitle mb-0">
            Manage and monitor your integration documents in one place.
        </p>
    </div>

    <div class="page-heading-actions">
        <a href="#"
           id="btnBulkDelete"
           class="btn btn-outline-danger d-none bulk-delete-btn">
            Delete selected
        </a>

        <a href="/upload" class="btn btn-primary add-document-btn">
            <span>＋</span>
            <span>Add Document</span>
        </a>
    </div>
</div>







res.locals.currentPath = req.path;



<a href="/"
   class="sidebar-link <%= currentPath === '/' ? 'active' : '' %>">
    <span class="sidebar-link-icon">⌂</span>
    <span class="sidebar-link-text">Dashboard</span>
</a>






/* =========================================
   DASHBOARD PAGE
========================================= */

.app-main {
    flex: 1 1 0;
    min-width: 0;
    min-height: 100vh;
    padding: 38px 42px;
    background: #f5f7fb;
}

.page-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 22px;
    margin-bottom: 26px;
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
    gap: 8px;
    min-height: 42px;
    padding: 0 17px;
    border-radius: 8px;
    background: #087bfa;
    box-shadow: 0 4px 10px rgba(0, 123, 255, .16);
    font-size: 13px;
    font-weight: 600;
}

/* =========================================
   INTEGRATION TABLE
========================================= */

.integration-table-card {
    overflow: hidden;
    border: 1px solid #e6ebf2 !important;
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 3px 14px rgba(31, 45, 61, .045);
}

.integration-table {
    width: 100%;
    min-width: 980px;
    margin-bottom: 0;
    border-collapse: separate;
    border-spacing: 0;
}

.integration-table thead th {
    padding: 15px 13px;
    border: 0 !important;
    border-bottom: 1px solid #e6ebf2 !important;
    background: #f7f9fc;
    color: #64748b;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: .55px;
    text-transform: uppercase;
    white-space: nowrap;
}

.integration-table tbody td {
    padding: 15px 13px;
    border: 0 !important;
    border-bottom: 1px solid #eef1f5 !important;
    color: #526176;
    font-size: 12px;
    vertical-align: middle;
}

.integration-table tbody tr:hover td {
    background: #f8fbff;
}

.integration-table tbody td:nth-child(2) {
    color: #25364b;
    font-size: 13px;
    font-weight: 600;
}

.integration-table .badge {
    border-radius: 6px;
    font-size: 10px;
    font-weight: 600;
}

.integration-table .badge-primary {
    background: #edf5ff;
    color: #1769c2;
}

.integration-table .btn-outline-primary {
    border-color: #c8dcf5;
    border-radius: 6px;
    color: #1769c2;
    font-size: 11px;
    font-weight: 600;
}

/* =========================================
   RESPONSIVE
========================================= */

@media (max-width: 768px) {
    .app-shell,
    .upload-page {
        flex-direction: column;
    }

    .app-sidebar {
        position: relative;
        width: 100%;
        min-width: 0;
        min-height: auto;
        flex: 0 0 auto;
    }

    .app-main {
        min-height: auto;
        padding: 24px 18px;
    }

    .page-heading {
        align-items: flex-start;
        flex-direction: column;
    }
}

@media (max-width: 576px) {
    .app-main {
        padding: 20px 12px;
    }

    .page-title {
        font-size: 21px;
    }
}

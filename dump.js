<div class="d-flex w-100 upload-page" style="min-height: 100vh;">

    <%- include('./partials/sidebar.ejs') %>

    <main class="flex-fill p-5 overflow-auto">
        <div class="container-fluid px-0 upload-container">
        
        
        
        
        
        <div class="page-heading">
    <div>
        <span class="page-eyebrow">SYSTEM CONFIGURATION</span>

        <h1 class="page-title">Manage API Name</h1>

        <p class="page-subtitle mb-0">
            Register and manage API names used in document integrations.
        </p>
    </div>

    <div class="page-heading-actions">
        <a href="/" class="upload-back-link">
            <span aria-hidden="true">←</span>
            Back to Dashboard
        </a>
    </div>
</div>








<div class="card border-0 shadow-sm rounded-lg mb-4 api-create-card">
    <div class="card-body p-4">
        <div class="mb-3">
            <h6 class="font-weight-bold mb-1">
                Add New API
            </h6>

            <small class="text-muted">
                Input API name with max 150 characters.
            </small>
        </div>

        <form action="/add_api" method="POST" id="formAddApi">
            <input type="hidden" name="_csrf" value="<%= csrfToken %>">

            <div class="form-group mb-3">
                <label for="apiName" class="api-form-label">
                    API Name
                </label>

                <input
                    type="text"
                    class="form-control api-form-input"
                    id="apiName"
                    name="apiName"
                    placeholder="Example: QRIS MPM SNAP"
                    maxlength="150"
                    autocomplete="off"
                    required
                >

                <small class="form-text text-muted">
                    Maximum 150 characters.
                </small>
            </div>

            <div class="d-flex justify-content-end">
                <button type="submit" class="btn btn-primary px-4">
                    Add API
                </button>
            </div>
        </form>
    </div>
</div>







<div class="integration-table-card api-management-card">

    <div class="integration-table-topbar">
        <div>
            <h6 class="integration-table-heading mb-1">
                Registered API
            </h6>

            <p class="integration-table-description mb-0">
                Browse and manage your registered API names.
            </p>
        </div>

        <small
            class="table-info-text"
            id="apiSearchStatus"
            aria-live="polite"
        >
            Showing <%= dataLength %> API names
        </small>
    </div>

    <div class="api-management-search">
        <%- include('./partials/search.ejs', {
            searchInputId: 'apiSearch',
            clearButtonId: 'clearApiSearch',
            searchPlaceholder: 'Search API name...',
            searchAriaLabel: 'Search registered API names'
        }) %>
    </div>

    <div class="table-responsive integration-table-scroll">
        <table class="table integration-table api-management-table mb-0">
            <thead>
                <tr>
                    <th scope="col" class="column-number">
                        No.
                    </th>

                    <th scope="col">
                        API Name
                    </th>

                    <th scope="col" class="text-center api-management-action-column">
                        Action
                    </th>
                </tr>
            </thead>

            <tbody id="apiTableBody">

                <%- rowsData %>

                <tr id="apiNoResults" hidden>
                    <td colspan="3">
                        <div class="table-empty-state">
                            <div class="empty-state-title">
                                No matching API found
                            </div>

                            <p>
                                Try another API name or clear your search.
                            </p>
                        </div>
                    </td>
                </tr>

            </tbody>
        </table>
    </div>

    <div class="integration-table-footer">
        <small
            class="table-info-text"
            id="apiPaginationInfo"
            aria-live="polite"
        ></small>

        <nav aria-label="API table pagination">
            <ul
                class="pagination pagination-sm mb-0"
                id="apiPagination"
            ></ul>
        </nav>
    </div>

</div>


















        
        
        
        
        
<div class="d-flex w-100 upload-page" style="min-height: 100vh;">

    <%- include('./partials/sidebar.ejs') %>

    <main class="flex-fill p-5 overflow-auto">
        <div class="container-fluid px-0 upload-container">
        
        
        
        
        
        
        
        <div class="page-heading">
    <div>
        <span class="page-eyebrow">SYSTEM CONFIGURATION</span>

        <h1 class="page-title">Upload Configuration</h1>

        <p class="page-subtitle mb-0">
            Manage document upload limits and allowed file extensions.
        </p>
    </div>

    <div class="page-heading-actions">
        <a href="/" class="upload-back-link">
            <span aria-hidden="true">←</span>
            Back to Dashboard
        </a>
    </div>
</div>







/* =========================================
   API MANAGEMENT PAGE
========================================= */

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







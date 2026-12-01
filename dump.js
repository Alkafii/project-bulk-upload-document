<body class="bg-light">

    <div class="app-layout">

        <%- include('./partials/sidebar.ejs') %>

        <main class="app-main">

            <div class="container-fluid px-0 app-content">

                <!-- PAGE HEADER -->
                <div class="mb-4 flex-shrink-0">
                    <h3 class="font-weight-bold text-primary mb-2">
                        Manage API Name
                    </h3>

                    <p class="text-muted mb-0">
                        Manage the list of API names used during integration uploads.
                    </p>
                </div>

                <!-- ALERT -->
                <div class="flex-shrink-0">
                    <%- include('./partials/alerts.ejs') %>
                </div>

                <!-- ADD API -->
                <div class="card shadow-sm border-0 rounded-lg mb-4 flex-shrink-0">

                    <div class="card-body p-4">

                        <h6 class="font-weight-bold mb-3">
                            Add New API
                        </h6>

                        <hr>

                        <form action="/add_api" method="POST" id="formAddApi">

                            <input
                                type="hidden"
                                name="_csrf"
                                value="<%= csrfToken %>"
                            >

                            <div class="form-group mb-3">

                                <label for="apiName" class="font-weight-bold">
                                    API Name <span class="text-danger">*</span>
                                </label>

                                <input
                                    type="text"
                                    class="form-control"
                                    id="apiName"
                                    name="apiName"
                                    placeholder="Example: QRIS MPM SNAP"
                                    maxlength="150"
                                    autocomplete="off"
                                    required
                                >

                                <small class="form-text text-muted">
                                    API Name maksimal 150 karakter.
                                </small>

                            </div>

                            <div class="d-flex justify-content-end">

                                <button
                                    type="reset"
                                    class="btn btn-light text-secondary mr-2"
                                >
                                    Reset
                                </button>

                                <button
                                    type="submit"
                                    class="btn btn-primary px-4"
                                >
                                    Save
                                </button>

                            </div>

                        </form>

                    </div>
                </div>
                
                
                
                
                
                
                
                
                
<!-- REGISTERED API -->
<div class="card shadow-sm border-0 rounded-lg api-card">

    <div class="card-body p-4 api-card-body">

        <!-- HEADER -->
        <div class="d-flex justify-content-between align-items-center mb-3 flex-shrink-0">

            <div>
                <h6 class="font-weight-bold mb-1">
                    Registered API
                </h6>

                <small class="text-muted">
                    Browse and manage your registered API names.
                </small>
            </div>

            <span class="badge badge-primary px-3 py-2" id="apiTotalBadge">
                <%= dataLength %> API
            </span>

        </div>

        <!-- SEARCH -->
        <div class="api-search-wrapper mb-3 flex-shrink-0">

            <div class="input-group">

                <div class="input-group-prepend">
                    <span class="input-group-text bg-white text-muted">
                        <span aria-hidden="true">&#128269;</span>
                    </span>
                </div>

                <input
                    type="search"
                    id="apiSearch"
                    class="form-control"
                    placeholder="Search API name..."
                    aria-label="Search registered API names"
                    autocomplete="off"
                >

                <div class="input-group-append">
                    <button
                        type="button"
                        id="clearApiSearch"
                        class="btn btn-light border"
                        hidden
                    >
                        Clear
                    </button>
                </div>

            </div>

            <small
                class="text-muted d-block mt-2"
                id="apiSearchStatus"
                aria-live="polite"
            >
                Showing <%= dataLength %> API names
            </small>

        </div>

        <hr class="mt-0 flex-shrink-0">

        <!-- TABLE SCROLL AREA -->
        <div class="api-table-scroll">

            <table class="table table-hover mb-0 api-table">

                <thead>
                    <tr>
                        <th scope="col" class="text-center api-number-column">
                            No.
                        </th>

                        <th scope="col">
                            API Name
                        </th>

                        <th scope="col" class="text-center api-action-column">
                            Action
                        </th>
                    </tr>
                </thead>

                <tbody id="apiTableBody">

                    <%- rowsData %>

                    <tr id="apiNoResults" hidden>
                        <td colspan="3" class="text-center py-5">

                            <div class="font-weight-bold text-dark mb-1">
                                No matching API found
                            </div>

                            <small class="text-muted">
                                Try another API name or clear your search.
                            </small>

                        </td>
                    </tr>

                </tbody>

            </table>

        </div>

        <!-- PAGINATION -->
        <div class="d-flex justify-content-between align-items-center pt-3 mt-2 border-top flex-shrink-0">

            <small
                class="text-muted"
                id="apiPaginationInfo"
            ></small>

            <nav aria-label="API table pagination">
                <ul
                    class="pagination pagination-sm mb-0"
                    id="apiPagination"
                ></ul>
            </nav>

        </div>

    </div>

</div>











/* =========================================
   API NAME PAGE LAYOUT
========================================= */

.app-layout {
    display: flex;
    width: 100%;
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
}

.app-main {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    height: 100%;
    padding: 48px;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    overflow-x: hidden;
}

.app-content {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
}

/* =========================================
   API REGISTERED CARD
========================================= */

.api-card {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.api-card-body {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

/* =========================================
   API SEARCH
========================================= */

.api-search-wrapper {
    width: 100%;
    max-width: 480px;
    flex-shrink: 0;
}

/* =========================================
   API TABLE SCROLL
========================================= */

.api-table-scroll {
    flex: 1 1 0;
    min-height: 0;
    min-width: 0;
    width: 100%;
    overflow: auto;
    position: relative;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    background: #fff;
}

.api-table {
    width: 100%;
    min-width: 520px;
    margin-bottom: 0;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
}

.api-table thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    background: #2563eb;
    color: #fff;
    border: 0;
    padding: 13px 16px;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
}

.api-table tbody td {
    padding: 13px 16px;
    vertical-align: middle;
    font-size: 14px;
    overflow-wrap: anywhere;
}

.api-table tbody tr:hover {
    background-color: #f8fafc;
}

.api-number-column {
    width: 65px;
}

.api-action-column {
    width: 160px;
}

.api-table tbody tr[hidden] {
    display: none !important;
}

/* =========================================
   API PAGINATION
========================================= */

#apiPagination {
    flex-wrap: wrap;
}

#apiPagination .page-link {
    color: #2563eb;
    cursor: pointer;
}

#apiPagination .page-item.active .page-link {
    background-color: #2563eb;
    border-color: #2563eb;
    color: #fff;
}

#apiPagination .page-item.disabled .page-link {
    cursor: not-allowed;
    color: #adb5bd;
}

/* =========================================
   RESPONSIVE
========================================= */

@media (max-width: 768px) {

    .app-main {
        padding: 24px;
    }

    .api-search-wrapper {
        max-width: 100%;
    }

    .api-table tbody td {
        padding: 11px 12px;
    }

}

@media (max-width: 576px) {

    .app-main {
        padding: 16px;
    }

}
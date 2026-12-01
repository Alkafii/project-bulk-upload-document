
let rowsData = "";

if (result.rows.length === 0) {
    rowsData = `
        <tr>
            <td colspan="3" class="text-center text-muted py-5">
                No registered API names found.
            </td>
        </tr>
    `;
} else {
    for (let i = 0; i < result.rows.length; i++) {
        const item = result.rows[i];
        const searchableName = escapeHTML(
            item.api_name.toLocaleLowerCase("id-ID")
        );

        rowsData += `
            <tr
                data-api-row
                data-search="${searchableName}"
            >
                <td class="text-center text-muted">
                    ${i + 1}
                </td>

                <td>
                    <span class="font-weight-semibold">
                        ${escapeHTML(item.api_name)}
                    </span>
                </td>

                <td class="text-center text-nowrap">
                    <button
                        type="button"
                        class="btn btn-sm btn-outline-primary mr-1"
                        data-toggle="modal"
                        data-target="#modalEditApi"
                        data-id="${item.id}"
                        data-name="${escapeHTML(item.api_name)}"
                        aria-label="Edit ${escapeHTML(item.api_name)}"
                    >
                        Edit
                    </button>

                    <button
                        type="button"
                        class="btn btn-sm btn-outline-danger"
                        data-toggle="modal"
                        data-target="#modalDeleteApi"
                        data-id="${item.id}"
                        data-name="${escapeHTML(item.api_name)}"
                        aria-label="Delete ${escapeHTML(item.api_name)}"
                    >
                        Delete
                    </button>
                </td>
            </tr>
        `;
    }
}







<div class="card shadow-sm border-0 rounded-lg overflow-hidden d-flex flex-column flex-fill min-height-0">

    <div class="card-body p-4 d-flex flex-column overflow-hidden flex-fill">

        <!-- TABLE HEADER -->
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

        <!-- TABLE -->
        <div class="api-table-scroll flex-fill">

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








(() => {
    "use strict";

    const searchInput = document.getElementById("apiSearch");
    const clearButton = document.getElementById("clearApiSearch");
    const tableBody = document.getElementById("apiTableBody");
    const searchStatus = document.getElementById("apiSearchStatus");
    const paginationInfo = document.getElementById("apiPaginationInfo");
    const pagination = document.getElementById("apiPagination");
    const noResults = document.getElementById("apiNoResults");
    const totalBadge = document.getElementById("apiTotalBadge");

    if (
        !searchInput ||
        !clearButton ||
        !tableBody ||
        !searchStatus ||
        !paginationInfo ||
        !pagination ||
        !noResults ||
        !totalBadge
    ) {
        return;
    }

    const allRows = Array.from(
        tableBody.querySelectorAll("tr[data-api-row]")
    );

    const itemsPerPage = 8;

    let currentPage = 1;
    let filteredRows = [...allRows];

    function getTotalPages() {
        return Math.ceil(filteredRows.length / itemsPerPage);
    }

    function renderPagination() {
        pagination.innerHTML = "";

        const totalPages = getTotalPages();

        if (totalPages <= 1) {
            return;
        }

        function createButton(label, targetPage, disabled, active) {
            const item = document.createElement("li");
            item.className = "page-item";

            if (disabled) item.classList.add("disabled");
            if (active) item.classList.add("active");

            const button = document.createElement("button");
            button.type = "button";
            button.className = "page-link";
            button.textContent = label;
            button.disabled = disabled;

            button.addEventListener("click", () => {
                currentPage = targetPage;
                renderTable();
            });

            item.appendChild(button);
            return item;
        }

        pagination.appendChild(
            createButton(
                "‹",
                currentPage - 1,
                currentPage === 1,
                false
            )
        );

        for (let page = 1; page <= totalPages; page++) {
            pagination.appendChild(
                createButton(
                    String(page),
                    page,
                    false,
                    currentPage === page
                )
            );
        }

        pagination.appendChild(
            createButton(
                "›",
                currentPage + 1,
                currentPage === totalPages,
                false
            )
        );
    }

    function renderTable() {
        const total = filteredRows.length;
        const totalPages = getTotalPages();

        if (totalPages > 0 && currentPage > totalPages) {
            currentPage = totalPages;
        }

        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = Math.min(
            startIndex + itemsPerPage,
            total
        );

        allRows.forEach(row => {
            row.hidden = true;
        });

        filteredRows
            .slice(startIndex, endIndex)
            .forEach(row => {
                row.hidden = false;
            });

        noResults.hidden = total !== 0;

        clearButton.hidden = searchInput.value.trim().length === 0;

        totalBadge.textContent = `${allRows.length} API`;

        if (total === 0) {
            searchStatus.textContent =
                allRows.length === 0
                    ? "No API names registered yet."
                    : "No matching API names found.";

            paginationInfo.textContent = "0 results";
        } else {
            searchStatus.textContent =
                `${total} API name${total === 1 ? "" : "s"} found`;

            paginationInfo.textContent =
                `Showing ${startIndex + 1}–${endIndex} of ${total}`;
        }

        renderPagination();
    }

    function filterApiNames() {
        const keyword = searchInput.value
            .trim()
            .toLocaleLowerCase("id-ID");

        filteredRows = allRows.filter(row => {
            const apiName = (
                row.dataset.search || ""
            ).toLocaleLowerCase("id-ID");

            return apiName.includes(keyword);
        });

        currentPage = 1;
        renderTable();
    }

    searchInput.addEventListener("input", filterApiNames);

    clearButton.addEventListener("click", () => {
        searchInput.value = "";
        filterApiNames();
        searchInput.focus();
    });

    renderTable();

})();








/* API NAME TABLE */

.min-height-0 {
    min-height: 0;
}

.api-search-wrapper {
    max-width: 480px;
    width: 100%;
}

.api-table-scroll {
    min-height: 0;
    overflow: auto;
    border-radius: 6px;
}

.api-table {
    min-width: 520px;
    border-collapse: separate;
    border-spacing: 0;
}

.api-table thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    background: #2563eb;
    color: #fff;
    border-top: 0;
    border-bottom: 0;
    padding: 13px 16px;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
}

.api-table tbody td {
    padding: 13px 16px;
    vertical-align: middle;
    font-size: 14px;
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

@media (max-width: 768px) {
    .api-search-wrapper {
        max-width: 100%;
    }

    .api-table tbody td {
        padding: 11px 12px;
    }
}







noResults.hidden = total !== 0 || allRows.length === 0;
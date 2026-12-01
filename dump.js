router.get("/add_api", checkAuth, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, api_name
             FROM api_name
             ORDER BY api_name ASC`
        );

        let rowsData = "";

        if (result.rows.length === 0) {
            rowsData = `
                <tr id="apiEmptyDatabaseRow">
                    <td colspan="3" class="text-center text-muted py-5">
                        No registered API names found.
                    </td>
                </tr>
            `;
        } else {
            for (let i = 0; i < result.rows.length; i++) {
                const item = result.rows[i];

                rowsData += `
                    <tr
                        data-api-row
                        data-search="${escapeHTML(item.api_name.toLocaleLowerCase("id-ID"))}"
                    >
                        <td class="text-center text-muted api-row-number">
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

        return res.render("add_api.ejs", {
            rowsData,
            dataLength: result.rows.length,
            successMessage: req.flash("success")[0] || "",
            errorMessage: req.flash("error")[0] || ""
        });

    } catch (err) {
        console.error("GET /add_api error:", err);

        return res.status(500).send(
            "Gagal mengambil daftar API Name."
        );
    }
});








<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <title>Manage API Name</title>

    <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/css/bootstrap.min.css"
        integrity="sha384-Vkoo8x4CGsO3+Hhxv8T/Q5PaX5f8x7l8P5x5x5x5x5x5x5x5x5x5x5x5x5x5x5x5"
        crossorigin="anonymous"
    >

    <link rel="stylesheet" href="/style/style.css">
</head>

<body class="bg-light">
    <div class="d-flex w-100" style="height: 100vh; overflow: hidden;">

        <%- include('./partials/sidebar.ejs') %>

        <main class="flex-fill p-5 d-flex flex-column overflow-hidden">
            <div class="container-fluid px-0 flex-fill d-flex flex-column overflow-hidden">

                <div class="mb-4 flex-shrink-0">
                    <h3 class="font-weight-bold text-primary mb-2">
                        Manage API Name
                    </h3>

                    <p class="text-muted mb-0">
                        Manage the list of API names used during integration uploads.
                    </p>
                </div>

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
                <div class="card shadow-sm border-0 rounded-lg overflow-hidden d-flex flex-column flex-fill min-height-0">

                    <div class="card-body p-4 d-flex flex-column overflow-hidden flex-fill">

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

                            <span
                                class="badge badge-primary px-3 py-2"
                                id="apiTotalBadge"
                            >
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

            </div>
        </main>
    </div>

    <!-- EDIT MODAL -->
    <div
        class="modal fade"
        id="modalEditApi"
        tabindex="-1"
        role="dialog"
        aria-labelledby="modalEditApiTitle"
        aria-hidden="true"
    >
        <div class="modal-dialog modal-dialog-centered" role="document">

            <form
                action="/add_api/update"
                method="POST"
                class="modal-content"
                id="formEditApi"
            >

                <div class="modal-header">
                    <h5 class="modal-title" id="modalEditApiTitle">
                        Edit API Name
                    </h5>

                    <button
                        type="button"
                        class="close"
                        data-dismiss="modal"
                        aria-label="Close"
                    >
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>

                <div class="modal-body">

                    <input
                        type="hidden"
                        name="_csrf"
                        value="<%= csrfToken %>"
                    >

                    <input
                        type="hidden"
                        name="id"
                        id="editApiId"
                    >

                    <div class="form-group mb-0">
                        <label for="editApiName">
                            API Name <span class="text-danger">*</span>
                        </label>

                        <input
                            type="text"
                            class="form-control"
                            id="editApiName"
                            name="apiName"
                            maxlength="150"
                            required
                        >
                    </div>

                </div>

                <div class="modal-footer">

                    <button
                        type="button"
                        class="btn btn-light"
                        data-dismiss="modal"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        class="btn btn-primary"
                    >
                        Save Changes
                    </button>

                </div>

            </form>
        </div>
    </div>

    <!-- DELETE MODAL -->
    <div
        class="modal fade"
        id="modalDeleteApi"
        tabindex="-1"
        role="dialog"
        aria-labelledby="modalDeleteApiTitle"
        aria-hidden="true"
    >
        <div class="modal-dialog modal-dialog-centered" role="document">

            <form
                action="/add_api/delete"
                method="POST"
                class="modal-content"
                id="formDeleteApi"
            >

                <div class="modal-header">
                    <h5 class="modal-title" id="modalDeleteApiTitle">
                        Delete API Name
                    </h5>

                    <button
                        type="button"
                        class="close"
                        data-dismiss="modal"
                        aria-label="Close"
                    >
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>

                <div class="modal-body">

                    <input
                        type="hidden"
                        name="_csrf"
                        value="<%= csrfToken %>"
                    >

                    <input
                        type="hidden"
                        name="id"
                        id="deleteApiId"
                    >

                    <p class="mb-0">
                        Are you sure you want to delete API Name
                        <strong id="deleteApiName"></strong>?
                    </p>

                </div>

                <div class="modal-footer">

                    <button
                        type="button"
                        class="btn btn-light"
                        data-dismiss="modal"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        class="btn btn-danger"
                    >
                        Delete
                    </button>

                </div>

            </form>
        </div>
    </div>

    <!-- SCRIPTS -->
    <script src="https://code.jquery.com/jquery-3.4.1.slim.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.0/dist/umd/popper.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/js/bootstrap.min.js"></script>

    <script>
        (() => {
            "use strict";

            const editModal = document.getElementById("modalEditApi");
            const deleteModal = document.getElementById("modalDeleteApi");

            $(editModal).on("show.bs.modal", function (event) {
                const button = event.relatedTarget;

                document.getElementById("editApiId").value =
                    button.getAttribute("data-id");

                document.getElementById("editApiName").value =
                    button.getAttribute("data-name");
            });

            $(editModal).on("shown.bs.modal", function () {
                document.getElementById("editApiName").focus();
            });

            $(deleteModal).on("show.bs.modal", function (event) {
                const button = event.relatedTarget;

                document.getElementById("deleteApiId").value =
                    button.getAttribute("data-id");

                document.getElementById("deleteApiName").textContent =
                    button.getAttribute("data-name");
            });
        })();

        // API TABLE: SEARCH AND PAGINATION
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

            function createPageButton(label, targetPage, disabled, active) {
                const item = document.createElement("li");
                item.className = "page-item";

                if (disabled) {
                    item.classList.add("disabled");
                }

                if (active) {
                    item.classList.add("active");
                }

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

            function renderPagination() {
                pagination.innerHTML = "";

                const totalPages = getTotalPages();

                if (totalPages <= 1) {
                    return;
                }

                pagination.appendChild(
                    createPageButton(
                        "‹",
                        currentPage - 1,
                        currentPage === 1,
                        false
                    )
                );

                for (let page = 1; page <= totalPages; page++) {
                    pagination.appendChild(
                        createPageButton(
                            String(page),
                            page,
                            false,
                            currentPage === page
                        )
                    );
                }

                pagination.appendChild(
                    createPageButton(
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

                const visibleRows = filteredRows.slice(startIndex, endIndex);

                visibleRows.forEach((row, index) => {
                    row.hidden = false;

                    const numberCell = row.querySelector(".api-row-number");

                    if (numberCell) {
                        numberCell.textContent = startIndex + index + 1;
                    }
                });

                // Hindari pesan kosong ganda ketika database belum memiliki data.
                noResults.hidden = total !== 0 || allRows.length === 0;

                clearButton.hidden =
                    searchInput.value.trim().length === 0;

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
    </script>

</body>
</html>









<link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/css/bootstrap.min.css"
>



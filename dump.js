
<div class="integration-table-card">
    <div class="integration-table-topbar">
        <div>
            <h6 class="integration-table-heading mb-1">
                Integration Records
            </h6>
            <p class="integration-table-description mb-0">
                A complete list of registered integration documents.
            </p>
        </div>

        <span class="integration-table-hint">
            <span class="integration-status-dot"></span>
            Live records
        </span>
    </div>

    <div class="table-responsive integration-table-scroll">
        <table
            class="table integration-table mb-0"
            data-column-count="<%= isAdmin ? 9 : 8 %>"
        >
            <thead>
                <tr>
                    <th class="column-number">
                        <div class="table-select-all">
                            <input
                                type="checkbox"
                                id="check"
                                class="check"
                                aria-label="Select all rows"
                            >
                            <span>No.</span>
                        </div>
                    </th>

                    <th
                        class="sortable-header"
                        data-sort="partner"
                        tabindex="0"
                        role="button"
                        aria-label="Sort by partner"
                    >
                        Partner <span class="sort-icon">↕</span>
                    </th>

                    <th
                        class="sortable-header"
                        data-sort="api"
                        tabindex="0"
                        role="button"
                        aria-label="Sort by API name"
                    >
                        API Name <span class="sort-icon">↕</span>
                    </th>

                    <% if (isAdmin) { %>
                        <th
                            class="sortable-header"
                            data-sort="user"
                            tabindex="0"
                            role="button"
                            aria-label="Sort by creator"
                        >
                            Created By <span class="sort-icon">↕</span>
                        </th>
                    <% } %>

                    <th
                        class="sortable-header"
                        data-sort="created"
                        tabindex="0"
                        role="button"
                        aria-label="Sort by creation date"
                    >
                        Created Date <span class="sort-icon">↕</span>
                    </th>

                    <th
                        class="sortable-header"
                        data-sort="updated"
                        tabindex="0"
                        role="button"
                        aria-label="Sort by last update"
                    >
                        Last Update <span class="sort-icon">↕</span>
                    </th>

                    <th class="text-center">Documents</th>
                    <th class="text-right">Total Size</th>
                    <th class="text-center">Action</th>
                </tr>
            </thead>

            <tbody>
                <%- tableRows %>
            </tbody>
        </table>
    </div>

    <div class="integration-table-footer">
        <small id="tableInfo" class="table-info-text"></small>

        <nav aria-label="Integration table pagination">
            <ul
                id="integrationPagination"
                class="pagination pagination-sm mb-0"
            ></ul>
        </nav>
    </div>
</div>










if (integrations.length === 0) {
    const columnCount = isAdmin ? 9 : 8;

    tableRows = `
        <tr class="empty-table-row">
            <td colspan="${columnCount}">
                <div class="table-empty-state">
                    <div class="empty-state-icon">▤</div>
                    <div class="empty-state-title">
                        No integration records yet
                    </div>
                    <p>
                        Upload your first integration document
                        to get started.
                    </p>
                    <a href="/upload" class="btn btn-primary btn-sm">
                        Upload Documents
                    </a>
                </div>
            </td>
        </tr>
    `;
} else {
    for (let i = 0; i < integrations.length; i++) {
        const item = integrations[i];

        const sizeMB = (
            Number(item.total_file_size || 0) /
            (1024 * 1024)
        ).toFixed(2);

        let createdAt = "-";
        let updatedAt = "-";

        if (item.created_at) {
            createdAt = new Date(item.created_at).toLocaleString(
                "id-ID",
                { timeZone: "Asia/Jakarta" }
            );
        }

        if (item.updated_at) {
            updatedAt = new Date(item.updated_at).toLocaleString(
                "id-ID",
                { timeZone: "Asia/Jakarta" }
            );
        }

        const createdBy = item.created_by || "Unknown";

        const searchableValues = [
            item.name,
            item.api_name,
            item.va_type || "",
            createdAt,
            updatedAt,
            ...(isAdmin ? [createdBy] : [])
        ];

        const uploadedCount = Number(item.uploaded_count || 0);

        const [createdDate, createdTime] = createdAt.split(", ");
        const [updatedDate, updatedTime] = updatedAt.split(", ");

        tableRows += `
            <tr
                class="integration-data-row"
                data-search="${escapeHTML(searchableValues.join(" "))}"
                data-api="${escapeHTML(item.api_name)}"
            >
                <td class="column-number">
                    <div class="table-row-number">
                        <input
                            class="form-check-input check"
                            type="checkbox"
                            id="check_${item.id}"
                            value="${item.id}"
                            data-name="${escapeHTML(item.name)}"
                        >

                        <span class="row-index">${i + 1}</span>
                    </div>
                </td>

                <td class="partner-cell">
                    <div class="partner-name">
                        ${escapeHTML(item.name)}
                    </div>
                    <small class="partner-caption">
                        Integration partner
                    </small>
                </td>

                <td>
                    <div class="api-name">
                        ${escapeHTML(item.api_name)}
                    </div>
                    ${
                        item.va_type
                            ? `<small class="api-type">
                                ${escapeHTML(item.va_type)}
                               </small>`
                            : ""
                    }
                </td>

                ${
                    isAdmin
                        ? `
                            <td>
                                <span class="creator-label">
                                    <span class="creator-avatar">
                                        ${escapeHTML(createdBy.charAt(0).toUpperCase())}
                                    </span>
                                    <span>${escapeHTML(createdBy)}</span>
                                </span>
                            </td>
                        `
                        : ""
                }

                <td>
                    <div class="table-date">
                        ${escapeHTML(createdDate || "-")}
                    </div>
                    ${
                        createdTime
                            ? `<small class="table-time">
                                ${escapeHTML(createdTime)}
                               </small>`
                            : ""
                    }
                </td>

                <td>
                    <div class="table-date">
                        ${escapeHTML(updatedDate || "-")}
                    </div>
                    ${
                        updatedTime
                            ? `<small class="table-time">
                                ${escapeHTML(updatedTime)}
                               </small>`
                            : ""
                    }
                </td>

                <td class="text-center">
                    <span class="document-count">
                        ${uploadedCount}
                        <span>
                            ${uploadedCount === 1 ? "file" : "files"}
                        </span>
                    </span>
                </td>

                <td class="size-cell">
                    <span class="file-size">
                        ${sizeMB} MB
                    </span>
                </td>

                <td class="text-center">
                    <a
                        href="/read_data?id=${encodeURIComponent(item.id)}"
                        class="table-view-btn"
                        aria-label="View documents for ${escapeHTML(item.name)}"
                    >
                        View
                        <span aria-hidden="true">→</span>
                    </a>
                </td>
            </tr>
        `;
    }
}










/* =====================================================
   INTEGRATION TABLE - DASHBOARD
===================================================== */

.integration-table-card {
    width: 100%;
    overflow: hidden;
    background: #ffffff;
    border: 1px solid #e5eaf1;
    border-radius: 12px;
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
    color: #25364b;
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
    color: #64748b;
    font-size: 11px;
    white-space: nowrap;
}

.integration-status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #16a34a;
}

.integration-table-scroll {
    width: 100%;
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
    border: 0 !important;
    border-bottom: 1px solid #e8edf4 !important;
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
    border: 0 !important;
    border-bottom: 1px solid #edf0f5 !important;
    color: #64748b;
    font-size: 12px;
    vertical-align: middle;
}

.integration-table tbody tr:last-child td {
    border-bottom: 0 !important;
}

.integration-table tbody tr {
    transition: background-color 0.15s ease;
}

.integration-table tbody tr:hover td {
    background: #f8fbff;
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
    accent-color: #087bfa;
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
    color: #25364b;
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
    border-radius: 8px;
    background: #edf4ff;
    color: #1769c2;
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
    color: #1769c2;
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
    background: #ffffff;
    color: #1769c2;
    font-size: 11px;
    font-weight: 600;
    text-decoration: none;
    transition: all 0.18s ease;
}

.table-view-btn:hover {
    border-color: #087bfa;
    background: #087bfa;
    color: #ffffff;
    text-decoration: none;
}

.sortable-header {
    cursor: pointer;
    user-select: none;
}

.sortable-header:hover {
    background: #edf4ff !important;
    color: #1769c2 !important;
}

.sortable-header:focus-visible {
    outline: 2px solid #087bfa;
    outline-offset: -3px;
}

.sort-icon {
    margin-left: 4px;
    color: #a0aec0;
    font-size: 10px;
}

.sortable-header:hover .sort-icon {
    color: #087bfa;
}

.integration-table-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding: 14px 20px;
    border-top: 1px solid #edf0f5;
    background: #ffffff;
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
    border: 1px solid #e5eaf1;
    border-radius: 6px;
    background: #ffffff;
    color: #64748b;
    font-size: 11px;
    text-align: center;
}

#integrationPagination .page-item.active .page-link {
    border-color: #087bfa;
    background: #087bfa;
    color: #ffffff;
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
    color: #087bfa;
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

@media (max-width: 768px) {
    .integration-table-topbar {
        padding: 16px;
    }

    .integration-table-footer {
        align-items: flex-start;
        flex-direction: column;
        padding: 14px 16px;
    }
}

@media (max-width: 576px) {
    .integration-table-hint {
        font-size: 10px;
    }

    .integration-table-heading {
        font-size: 13px;
    }

    .integration-table-description {
        font-size: 11px;
    }

    .integration-table-topbar {
        align-items: flex-start;
    }
}






if (currentSortColumn === columnType) {
    isAscending = !isAscending;
} else {
    currentSortColumn = columnType;
    isAscending = true;
}




headers.forEach(header => {
    function handleSort() {
        const columnType = header.dataset.sort;
        sortRows(columnType);
    }

    header.addEventListener("click", handleSort);

    header.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleSort();
        }
    });
});






const tableColumnCount = document.querySelector(
    ".integration-table"
).dataset.columnCount;

const noResultsRow = document.createElement("tr");

noResultsRow.innerHTML = `
    <td colspan="${tableColumnCount}" class="text-center py-5">
        <div class="font-weight-bold mb-1">
            No matching integrations found
        </div>
        <small class="text-muted">
            Try changing your search keywords or filters.
        </small>
    </td>
`;



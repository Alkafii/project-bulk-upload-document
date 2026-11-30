<div class="dashboard-search mb-3">
    <div class="dashboard-search-input-wrap">
        <span class="dashboard-search-icon" aria-hidden="true">⌕</span>

        <input
            type="search"
            id="integrationSearch"
            class="form-control dashboard-search-input"
            placeholder="Search partner, API name, or date..."
            aria-label="Search integration documents"
            autocomplete="off"
        >

        <button
            type="button"
            id="clearIntegrationSearch"
            class="dashboard-search-clear"
            aria-label="Clear search"
            hidden
        >
            &times;
        </button>
    </div>

    <div class="dashboard-search-meta">
        <small
            id="integrationSearchStatus"
            class="text-muted"
            aria-live="polite"
        >
            Search integration documents
        </small>
    </div>
</div>







tableRows += `<tr
    class="align-middle"
    data-search="${escapeHTML([
        item.name,
        item.api_name,
        item.va_type || "",
        createdAt,
        updatedAt
    ].join(" "))}"
>







(() => {
    "use strict";

    const searchInput = document.getElementById("integrationSearch");
    const clearButton = document.getElementById("clearIntegrationSearch");
    const searchStatus = document.getElementById("integrationSearchStatus");
    const tableBody = document.querySelector(".table tbody");

    if (!searchInput || !clearButton || !searchStatus || !tableBody) {
        return;
    }

    const rows = Array.from(
        tableBody.querySelectorAll("tr[data-search]")
    );

    const initialEmptyRow = tableBody.querySelector("tr:not([data-search])");

    const noResultsRow = document.createElement("tr");

    noResultsRow.innerHTML = `
        <td colspan="8" class="text-center text-muted py-5">
            <div class="font-weight-bold mb-1">
                No matching integrations found
            </div>
            <small>
                Try another partner name or API keyword.
            </small>
        </td>
    `;

    function filterIntegrations() {
        const query = searchInput.value
            .trim()
            .toLocaleLowerCase("id-ID");

        let visibleCount = 0;

        rows.forEach((row) => {
            const searchableText = (
                row.dataset.search || ""
            ).toLocaleLowerCase("id-ID");

            const isMatch = searchableText.includes(query);

            row.hidden = !isMatch;

            if (isMatch) {
                visibleCount++;
            }
        });

        if (initialEmptyRow) {
            initialEmptyRow.hidden = query.length > 0;
        }

        if (query && visibleCount === 0 && rows.length > 0) {
            if (!noResultsRow.isConnected) {
                tableBody.appendChild(noResultsRow);
            }
        } else if (noResultsRow.isConnected) {
            noResultsRow.remove();
        }

        clearButton.hidden = query.length === 0;

        if (rows.length === 0) {
            searchStatus.textContent = "No integration data available";
        } else if (query.length === 0) {
            searchStatus.textContent =
                rows.length + (
                    rows.length === 1
                        ? " integration available"
                        : " integrations available"
                );
        } else {
            searchStatus.textContent =
                visibleCount + " of " + rows.length + " integrations found";
        }
    }

    searchInput.addEventListener("input", filterIntegrations);

    clearButton.addEventListener("click", () => {
        searchInput.value = "";
        filterIntegrations();
        searchInput.focus();
    });

    filterIntegrations();
})();









/* Dashboard integration search */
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
    color: #64748b;
    font-size: 22px;
    line-height: 1;
    pointer-events: none;
}

.dashboard-search-input {
    height: 44px;
    padding: 9px 42px;
    border: 1px solid #d7e1ee;
    border-radius: 9px;
    background: #fff;
    color: #26364a;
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
    transform: translateY(-50%);
    width: 27px;
    height: 27px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: #eef3f9;
    color: #64748b;
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
}

.dashboard-search-clear:hover {
    background: #dbeafe;
    color: #1d4ed8;
}

.dashboard-search-clear[hidden] {
    display: none;
}

.dashboard-search-meta {
    min-height: 20px;
    font-size: 12px;
}

.table tbody tr[hidden] {
    display: none !important;
}

@media (max-width: 576px) {
    .dashboard-search-input-wrap {
        max-width: none;
    }

    .dashboard-search {
        align-items: stretch;
    }
}










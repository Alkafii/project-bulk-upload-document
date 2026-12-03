<div class="integration-toolbar mb-3">

    <div class="integration-toolbar-header">
        <div>
            <h6 class="font-weight-bold mb-1">
                Integration List
            </h6>
            <small class="text-muted">
                Search and filter your integration data.
            </small>
        </div>

        <button
            type="button"
            id="resetFilters"
            class="btn btn-sm btn-light integration-reset-btn"
        >
            <span class="mr-1">&times;</span>
            Clear filters
        </button>
    </div>

    <div class="integration-filter-row">

        <div class="integration-search-column">
            <label for="integrationSearch" class="filter-label">
                Search
            </label>

            <%- include('./partials/search.ejs', {
                searchInputId: 'integrationSearch',
                clearButtonId: 'clearIntegrationSearch',
                searchPlaceholder: 'Search partner, API name, or date...',
                searchAriaLabel: 'Search integration documents'
            }) %>
        </div>

        <div class="integration-api-column">
            <label for="apiFilter" class="filter-label">
                API Name
            </label>

            <%- include('./partials/dropdown.ejs', {
                isFilter: true
            }) %>
        </div>

        <% if (isAdmin) { %>
            <div class="integration-user-column">
                <label for="userFilter" class="filter-label">
                    Created By
                </label>

                <select
                    id="userFilter"
                    class="form-control"
                    aria-label="Filter Created By"
                >
                    <option value="">All Users</option>
                    <%- rowsUserData %>
                </select>
            </div>
        <% } %>

    </div>

    <div
        id="activeFilterInfo"
        class="integration-filter-info text-muted"
    >
        Showing all integrations
    </div>

</div>







<div class="dashboard-search w-100">
    <div class="dashboard-search-input-wrap w-100">

        <span class="dashboard-search-icon" aria-hidden="true">
            ⌕
        </span>

        <input
            type="search"
            id="<%= searchInputId %>"
            class="form-control dashboard-search-input"
            placeholder="<%= searchPlaceholder %>"
            aria-label="<%= searchAriaLabel %>"
            autocomplete="off"
        >

        <button
            type="button"
            id="<%= clearButtonId %>"
            class="dashboard-search-clear"
            aria-label="Clear search"
            hidden
        >
            &times;
        </button>

    </div>
</div>













<select
    class="form-control integration-filter-control"
    id="<%= (typeof isFilter !== 'undefined' && isFilter)
        ? 'apiFilter'
        : 'integrationType' %>"
    name="<%= (typeof isFilter !== 'undefined' && isFilter)
        ? 'apiFilter'
        : 'integrationType' %>"
    <% if (!(typeof isFilter !== 'undefined' && isFilter)) { %>
        required
    <% } %>
>
    <% if (typeof isFilter !== 'undefined' && isFilter) { %>
        <option value="">All API</option>
    <% } else { %>
        <option value="" disabled selected>
            -- Select API Name --
        </option>
    <% } %>

    <%- rowsData %>
</select>










/* ========================================
   INTEGRATION TABLE TOOLBAR
======================================== */

.integration-toolbar {
    width: 100%;
    padding: 18px 20px 14px;
    margin-bottom: 18px;
    background: #ffffff;
    border: 1px solid #e5eaf1;
    border-radius: 10px;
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
    color: #26364a;
    font-size: 14px;
}

.integration-toolbar-header small {
    font-size: 12px;
}

.integration-reset-btn {
    color: #64748b;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    font-size: 12px;
    border-radius: 7px;
    transition: all 0.2s ease;
}

.integration-reset-btn:hover {
    color: #007bff;
    background: #f0f6ff;
    border-color: #b8d4ff;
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
    color: #64748b;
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
    background-color: #ffffff;
    color: #26364a;
    font-size: 13px;
    box-shadow: none;
    transition: border-color 0.2s ease,
                box-shadow 0.2s ease;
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
    font-size: 11px;
}

/* ========================================
   RESPONSIVE
======================================== */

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
}

@media (max-width: 576px) {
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
}









if (
    !searchInput ||
    !clearButton ||
    !tableBody ||
    !apiFilter ||
    !tableInfo ||
    !paginationUl
) {
    return;
}









const selectedUser = userFilter
    ? userFilter.value.trim().toLocaleLowerCase("id-ID")
    : "";
    
    
    
    
    
    
    
    
    

if (userFilter) {
    userFilter.addEventListener("change", () => {
        currentPage = 1;
        filterIntegrations();
        updateAndRender();
    });
}











const resetFilters = document.getElementById("resetFilters");
const activeFilterInfo = document.getElementById("activeFilterInfo");

resetFilters.addEventListener("click", () => {
    searchInput.value = "";
    apiFilter.value = "";

    if (userFilter) {
        userFilter.value = "";
    }

    currentPage = 1;
    filterIntegrations();
    updateAndRender();

    searchInput.focus();
});











const hasSearch = searchQuery.length > 0;
const hasApiFilter = selectedApi.length > 0;
const hasUserFilter = selectedUser.length > 0;

if (activeFilterInfo) {
    if (hasSearch || hasApiFilter || hasUserFilter) {
        activeFilterInfo.textContent =
            `Filtered results: ${filteredRows.length} integrations`;
    } else {
        activeFilterInfo.textContent =
            `Showing all ${rows.length} integrations`;
    }
}

resetFilters.hidden = !(
    hasSearch ||
    hasApiFilter ||
    hasUserFilter
);













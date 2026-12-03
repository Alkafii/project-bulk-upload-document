
<div class="integration-user-column">
    <label for="userFilterSearch" class="filter-label">
        Created By
    </label>

    <div class="user-filter-dropdown" id="userFilterDropdown">
        <button
            type="button"
            id="userFilterToggle"
            class="user-filter-toggle"
            aria-haspopup="true"
            aria-expanded="false"
            aria-controls="userFilterMenu"
        >
            <span id="userFilterLabel">All Users</span>
            <span class="user-filter-arrow">⌄</span>
        </button>

        <div
            id="userFilterMenu"
            class="user-filter-menu"
            hidden
        >
            <div class="user-filter-search-wrap">
                <span class="user-filter-search-icon">⌕</span>
                <input
                    type="search"
                    id="userFilterSearch"
                    placeholder="Search username..."
                    autocomplete="off"
                    aria-label="Search users"
                >
            </div>

            <div
                id="userFilterOptions"
                class="user-filter-options"
                role="listbox"
                aria-label="User options"
            ></div>
        </div>
    </div>

    <!-- Select tersembunyi sebagai nilai filter yang digunakan JavaScript -->
    <select id="userFilter" class="d-none" aria-hidden="true" tabindex="-1">
        <option value="">All Users</option>
        <%- rowsUserData %>
    </select>
</div>







const userFilterDropdown = document.getElementById("userFilterDropdown");
const userFilterToggle = document.getElementById("userFilterToggle");
const userFilterMenu = document.getElementById("userFilterMenu");
const userFilterSearch = document.getElementById("userFilterSearch");
const userFilterOptions = document.getElementById("userFilterOptions");
const userFilterLabel = document.getElementById("userFilterLabel");

function renderUserFilterOptions(keyword = "") {
    if (!userFilter || !userFilterOptions) return;

    const normalizedKeyword = keyword.trim().toLocaleLowerCase("id-ID");

    const options = Array.from(userFilter.options).filter(option => {
        return option.textContent
            .trim()
            .toLocaleLowerCase("id-ID")
            .includes(normalizedKeyword);
    });

    userFilterOptions.innerHTML = "";

    if (options.length === 0) {
        const emptyMessage = document.createElement("div");
        emptyMessage.className = "user-filter-empty";
        emptyMessage.textContent = "No users found";
        userFilterOptions.appendChild(emptyMessage);
        return;
    }

    options.forEach(option => {
        const item = document.createElement("button");

        item.type = "button";
        item.className = "user-filter-option";
        item.textContent = option.textContent.trim();

        if (option.value === userFilter.value) {
            item.classList.add("active");
        }

        item.addEventListener("click", () => {
            userFilter.value = option.value;
            userFilterLabel.textContent = option.textContent.trim();

            userFilterMenu.hidden = true;
            userFilterToggle.setAttribute("aria-expanded", "false");
            userFilterSearch.value = "";

            currentPage = 1;
            filterIntegrations();
            updateAndRender();

            renderUserFilterOptions();
        });

        userFilterOptions.appendChild(item);
    });
}

function closeUserFilter() {
    userFilterMenu.hidden = true;
    userFilterToggle.setAttribute("aria-expanded", "false");
}

if (userFilterDropdown && userFilter) {
    renderUserFilterOptions();

    userFilterToggle.addEventListener("click", () => {
        const isOpening = userFilterMenu.hidden;

        userFilterMenu.hidden = !isOpening;
        userFilterToggle.setAttribute(
            "aria-expanded",
            String(isOpening)
        );

        if (isOpening) {
            renderUserFilterOptions(userFilterSearch.value);
            userFilterSearch.focus();
        }
    });

    userFilterSearch.addEventListener("input", () => {
        renderUserFilterOptions(userFilterSearch.value);
    });

    userFilterSearch.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeUserFilter();
            userFilterToggle.focus();
        }
    });

    document.addEventListener("click", event => {
        if (!userFilterDropdown.contains(event.target)) {
            closeUserFilter();
        }
    });
}








/* Searchable Created By dropdown */

.user-filter-dropdown {
    position: relative;
    width: 100%;
}

.user-filter-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    height: 42px;
    padding: 0 13px;
    border: 1px solid #d7e1ee;
    border-radius: 8px;
    background: var(--white);
    color: var(--text-main);
    font-size: 13px;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.user-filter-toggle:hover,
.user-filter-toggle[aria-expanded="true"] {
    border-color: #80bdff;
}

.user-filter-toggle:focus {
    outline: none;
    border-color: #80bdff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.10);
}

.user-filter-arrow {
    margin-left: 10px;
    color: #64748b;
    font-size: 17px;
    line-height: 1;
}

.user-filter-menu {
    position: absolute;
    z-index: 1050;
    top: calc(100% + 7px);
    right: 0;
    left: 0;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--white);
    box-shadow: 0 10px 28px rgba(31, 45, 61, 0.14);
}

.user-filter-menu[hidden] {
    display: none !important;
}

.user-filter-search-wrap {
    position: relative;
    padding: 11px;
    border-bottom: 1px solid #edf0f5;
}

.user-filter-search-icon {
    position: absolute;
    top: 50%;
    left: 23px;
    color: #94a3b8;
    font-size: 18px;
    transform: translateY(-50%);
    pointer-events: none;
}

.user-filter-search-wrap input {
    width: 100%;
    height: 36px;
    padding: 0 10px 0 34px;
    border: 1px solid #d7e1ee;
    border-radius: 7px;
    background: #fff;
    color: var(--text-main);
    font-size: 12px;
    outline: none;
}

.user-filter-search-wrap input:focus {
    border-color: #80bdff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.08);
}

.user-filter-options {
    max-height: 220px;
    overflow-y: auto;
    padding: 5px;
}

.user-filter-option {
    display: block;
    width: 100%;
    padding: 9px 11px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--text-main);
    font-size: 12px;
    text-align: left;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
}

.user-filter-option:hover {
    background: #f1f6fd;
    color: var(--primary-dark);
}

.user-filter-option.active {
    background: #edf5ff;
    color: var(--primary-dark);
    font-weight: 700;
}

.user-filter-empty {
    padding: 16px 10px;
    color: var(--text-muted);
    font-size: 12px;
    text-align: center;
}






if (userFilterLabel) {
    userFilterLabel.textContent = "All Users";
}

if (userFilterSearch) {
    userFilterSearch.value = "";
}

if (userFilterMenu) {
    closeUserFilter();
}

renderUserFilterOptions();









clearButton.addEventListener("click", () => {
    searchInput.value = "";

    if (userFilter) {
        userFilter.value = "";
        userFilterLabel.textContent = "All Users";
        userFilterSearch.value = "";
        renderUserFilterOptions();
        closeUserFilter();
    }

    currentPage = 1;
    filterIntegrations();
    updateAndRender();
    searchInput.focus();
});

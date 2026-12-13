document.addEventListener("DOMContentLoaded", function () {
    const PAGE_SIZE = 10;

    const tableCards = document.querySelectorAll(
        ".workflow-stage-page .integration-table-card"
    );

    tableCards.forEach(function (card) {
        const table = card.querySelector(".integration-table");
        const tableBody = table?.querySelector("tbody");
        const tableWrapper = card.querySelector(".table-responsive");

        if (!table || !tableBody || !tableWrapper) {
            return;
        }

        const rows = Array.from(
            tableBody.querySelectorAll("tr:not(.workflow-filter-empty)")
        );
        const searchInput = card.querySelector("#workflowDocumentTypeSearch");
        const clearButton = card.querySelector("#clearWorkflowDocumentTypeSearch");
        const stageFilter = card.querySelector("#filterDocumentStage");
        const requirementFilter = card.querySelector("#filterDocumentRequirement");
        const statusFilter = card.querySelector("#filterDocumentStatus");
        const resetFiltersButton = card.querySelector("#resetWorkflowDocumentFilters");
        const emptyRow = tableBody.querySelector(".workflow-filter-empty");

        let filteredRows = [...rows];
        let currentPage = 1;
        let paginationContainer = null;
        let information = null;
        let paginationList = null;

        if (rows.length > PAGE_SIZE) {
            paginationContainer = document.createElement("div");
            paginationContainer.className = "workflow-pagination";

            information = document.createElement("div");
            information.className = "workflow-pagination-info";

            const navigation = document.createElement("nav");
            navigation.setAttribute("aria-label", "Table pagination");

            paginationList = document.createElement("ul");
            paginationList.className =
                "pagination workflow-pagination-list";

            navigation.appendChild(paginationList);
            paginationContainer.appendChild(information);
            paginationContainer.appendChild(navigation);

            tableWrapper.insertAdjacentElement(
                "afterend",
                paginationContainer
            );
        }

        function createPageButton(label, page, disabled, active) {
            const item = document.createElement("li");
            item.className = "page-item";

            if (disabled) item.classList.add("disabled");
            if (active) item.classList.add("active");

            const button = document.createElement("button");
            button.type = "button";
            button.className = "page-link";
            button.textContent = label;
            button.disabled = disabled;

            button.addEventListener("click", function () {
                if (disabled || page === currentPage) return;
                currentPage = page;
                render();
            });

            item.appendChild(button);
            return item;
        }

        function renderPagination(startIndex, endIndex, totalPages) {
            if (!paginationContainer || !paginationList || !information) {
                return;
            }

            information.textContent = filteredRows.length
                ? "Showing " + (startIndex + 1) + " to " + endIndex +
                  " of " + filteredRows.length + " entries"
                : "No entries found";

            paginationList.replaceChildren();

            if (totalPages <= 1) {
                paginationContainer.hidden = true;
                return;
            }

            paginationContainer.hidden = false;
            paginationList.appendChild(
                createPageButton("Previous", currentPage - 1, currentPage === 1, false)
            );

            for (let page = 1; page <= totalPages; page++) {
                paginationList.appendChild(
                    createPageButton(String(page), page, false, currentPage === page)
                );
            }

            paginationList.appendChild(
                createPageButton("Next", currentPage + 1, currentPage === totalPages, false)
            );
        }

        function render() {
            const totalItems = filteredRows.length;
            const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

            currentPage = Math.min(currentPage, totalPages);

            const startIndex = (currentPage - 1) * PAGE_SIZE;
            const endIndex = Math.min(startIndex + PAGE_SIZE, totalItems);
            const visibleRows = new Set(
                filteredRows.slice(startIndex, endIndex)
            );

            rows.forEach(function (row) {
                row.hidden = !visibleRows.has(row);
            });

            if (emptyRow) {
                emptyRow.hidden = totalItems !== 0;
            }

            renderPagination(startIndex, endIndex, totalPages);
        }

        function applyFilter() {
            const keyword = (searchInput?.value || "").trim().toLocaleLowerCase();
            const selectedStage = stageFilter?.value || "";
            const selectedRequirement = requirementFilter?.value || "";
            const selectedStatus = statusFilter?.value || "";

            filteredRows = rows.filter(function (row) {
                const matchesSearch = row.textContent.toLocaleLowerCase().includes(keyword);
                const matchesStage = !selectedStage || row.dataset.stageId === selectedStage;
                const matchesRequirement = !selectedRequirement ||
                    row.dataset.requirement === selectedRequirement;
                const matchesStatus = !selectedStatus ||
                    row.dataset.status === selectedStatus;

                return matchesSearch && matchesStage &&
                    matchesRequirement && matchesStatus;
            });

            currentPage = 1;

            if (clearButton) {
                clearButton.hidden = keyword.length === 0;
            }

            if (resetFiltersButton) {
                const hasActiveFilter = keyword.length > 0 || selectedStage ||
                    selectedRequirement || selectedStatus;
                resetFiltersButton.hidden = !hasActiveFilter;
            }

            render();
        }

        if (searchInput) {
            searchInput.addEventListener("input", applyFilter);
        }

        [stageFilter, requirementFilter, statusFilter].forEach(function (filter) {
            filter?.addEventListener("change", applyFilter);
        });

        if (clearButton && searchInput) {
            clearButton.addEventListener("click", function () {
                searchInput.value = "";
                applyFilter();
                searchInput.focus();
            });
        }

        if (resetFiltersButton) {
            resetFiltersButton.addEventListener("click", function () {
                if (searchInput) searchInput.value = "";
                if (stageFilter) stageFilter.value = "";
                if (requirementFilter) requirementFilter.value = "";
                if (statusFilter) statusFilter.value = "";
                applyFilter();
            });
        }

        render();
    });
});

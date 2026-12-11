document.addEventListener("DOMContentLoaded", function () {
    const PAGE_SIZE = 10;

    const searchInput = document.getElementById("documentTypeSearch");
    const stageFilter = document.getElementById("documentStageFilter");
    const requirementFilter = document.getElementById("documentRequirementFilter");
    const statusFilter = document.getElementById("documentStatusFilter");
    const resetButton = document.getElementById("resetDocumentTypeFilters");
    const filterInfo = document.getElementById("documentTypeFilterInfo");
    const totalLabel = document.getElementById("documentTypeTotal");

    const table = document.querySelector(
        ".workflow-stage-page .integration-table-card .integration-table"
    );

    const tableBody = table?.querySelector("tbody");
    const tableWrapper = table?.closest(".table-responsive");

    if (
        !searchInput ||
        !stageFilter ||
        !requirementFilter ||
        !statusFilter ||
        !resetButton ||
        !filterInfo ||
        !totalLabel ||
        !table ||
        !tableBody ||
        !tableWrapper
    ) {
        return;
    }

    const rows = Array.from(tableBody.querySelectorAll("tr"));
    const totalItems = rows.length;
    let currentPage = 1;

    const paginationContainer = document.createElement("div");
    paginationContainer.className = "workflow-pagination";
    paginationContainer.setAttribute("aria-label", "Document type pagination");

    const paginationInfo = document.createElement("div");
    paginationInfo.className = "workflow-pagination-info";

    const navigation = document.createElement("nav");
    navigation.setAttribute("aria-label", "Document type pages");

    const paginationList = document.createElement("ul");
    paginationList.className =
        "pagination workflow-pagination-list unified-pagination mb-0";

    navigation.appendChild(paginationList);
    paginationContainer.appendChild(paginationInfo);
    paginationContainer.appendChild(navigation);

    tableWrapper.insertAdjacentElement("afterend", paginationContainer);

    const noResultsRow = document.createElement("tr");
    noResultsRow.hidden = true;

    const noResultsCell = document.createElement("td");
    noResultsCell.colSpan = 6;
    noResultsCell.className = "py-4 text-center text-muted";
    noResultsCell.textContent =
        "No document types match the selected filters. Try adjusting or resetting your filters.";

    noResultsRow.appendChild(noResultsCell);
    tableBody.appendChild(noResultsRow);

    function getFilteredRows() {
        const searchTerm = searchInput.value.trim().toLocaleLowerCase();
        const selectedStage = stageFilter.value;
        const selectedRequirement = requirementFilter.value;
        const selectedStatus = statusFilter.value;

        return rows.filter(function (row) {
            const documentName = (row.dataset.documentName || "").toLocaleLowerCase();
            const stageName = (row.dataset.stageName || "").toLocaleLowerCase();

            const matchesSearch =
                !searchTerm ||
                documentName.includes(searchTerm) ||
                stageName.includes(searchTerm);

            const matchesStage =
                !selectedStage ||
                row.dataset.stageId === selectedStage;

            const matchesRequirement =
                !selectedRequirement ||
                row.dataset.requirement === selectedRequirement;

            const matchesStatus =
                !selectedStatus ||
                row.dataset.status === selectedStatus;

            return (
                matchesSearch &&
                matchesStage &&
                matchesRequirement &&
                matchesStatus
            );
        });
    }

    function createPageButton(label, page, disabled, active) {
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

        if (active) {
            button.setAttribute("aria-current", "page");
        }

        button.addEventListener("click", function () {
            if (disabled || page === currentPage) {
                return;
            }

            currentPage = page;
            render();
        });

        item.appendChild(button);
        return item;
    }

    function renderPagination(totalPages) {
        paginationList.replaceChildren();

        if (totalPages <= 1) {
            return;
        }

        paginationList.appendChild(
            createPageButton("Previous", currentPage - 1, currentPage === 1, false)
        );

        for (let page = 1; page <= totalPages; page++) {
            paginationList.appendChild(
                createPageButton(
                    String(page),
                    page,
                    false,
                    currentPage === page
                )
            );
        }

        paginationList.appendChild(
            createPageButton(
                "Next",
                currentPage + 1,
                currentPage === totalPages,
                false
            )
        );
    }

    function render() {
        const filteredRows = getFilteredRows();
        const filteredCount = filteredRows.length;
        const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));

        currentPage = Math.min(currentPage, totalPages);

        const startIndex = filteredCount === 0
            ? 0
            : (currentPage - 1) * PAGE_SIZE;

        const endIndex = Math.min(startIndex + PAGE_SIZE, filteredCount);

        rows.forEach(function (row) {
            row.hidden = true;
        });

        filteredRows.forEach(function (row, index) {
            const isOnCurrentPage =
                index >= startIndex &&
                index < endIndex;

            row.hidden = !isOnCurrentPage;

            if (isOnCurrentPage) {
                const position = row.querySelector(".workflow-position");

                if (position) {
                    position.textContent = String(index + 1);
                }
            }
        });

        noResultsRow.hidden = filteredCount !== 0;

        totalLabel.textContent =
            filteredCount === totalItems
                ? totalItems + " Document Types"
                : filteredCount + " of " + totalItems + " Document Types";

        filterInfo.textContent = filteredCount === totalItems
            ? "Showing all " + totalItems + " document types."
            : "Showing " + filteredCount + " of " + totalItems + " document types matching your filters.";

        paginationInfo.textContent = filteredCount === 0
            ? "Showing 0 entries"
            : "Showing " + (startIndex + 1) + " to " + endIndex +
              " of " + filteredCount + " entries";

        renderPagination(totalPages);
        paginationContainer.hidden = filteredCount <= PAGE_SIZE;
    }

    [searchInput, stageFilter, requirementFilter, statusFilter].forEach(function (control) {
        control.addEventListener(
            control === searchInput ? "input" : "change",
            function () {
                currentPage = 1;
                render();
            }
        );
    });

    resetButton.addEventListener("click", function () {
        searchInput.value = "";
        stageFilter.value = "";
        requirementFilter.value = "";
        statusFilter.value = "";
        currentPage = 1;
        render();
        searchInput.focus();
    });

    render();
});

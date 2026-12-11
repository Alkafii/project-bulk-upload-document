workflowTablePagination.js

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

        const rows = Array.from(tableBody.querySelectorAll("tr"));
        const totalItems = rows.length;

        if (totalItems <= PAGE_SIZE) {
            return;
        }

        const totalPages = Math.ceil(totalItems / PAGE_SIZE);
        let currentPage = 1;

        // Container pagination.
        const paginationContainer = document.createElement("div");
        paginationContainer.className = "workflow-pagination";

        const information = document.createElement("div");
        information.className = "workflow-pagination-info";

        const navigation = document.createElement("nav");
        navigation.setAttribute("aria-label", "Table pagination");

        const paginationList = document.createElement("ul");
        paginationList.className =
            "pagination workflow-pagination-list";

        navigation.appendChild(paginationList);

        paginationContainer.appendChild(information);
        paginationContainer.appendChild(navigation);

        tableWrapper.insertAdjacentElement(
            "afterend",
            paginationContainer
        );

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

            button.addEventListener("click", function () {
                if (disabled || page === currentPage) {
                    return;
                }

                currentPage = page;
                renderPagination();
            });

            item.appendChild(button);

            return item;
        }

        function renderPagination() {
            const startIndex = (currentPage - 1) * PAGE_SIZE;
            const endIndex = Math.min(
                startIndex + PAGE_SIZE,
                totalItems
            );

            // Tampilkan hanya 10 baris pada halaman aktif.
            rows.forEach(function (row, index) {
                row.style.display = (
                    index >= startIndex &&
                    index < endIndex
                ) ? "" : "none";
            });

            // Informasi jumlah data.
            information.replaceChildren();

            const infoText = document.createElement("span");
            infoText.append(
                "Showing ",
                String(startIndex + 1),
                " to ",
                String(endIndex),
                " of ",
                String(totalItems),
                " entries"
            );

            information.appendChild(infoText);

            // Render tombol pagination.
            paginationList.replaceChildren();

            paginationList.appendChild(
                createPageButton(
                    "Previous",
                    currentPage - 1,
                    currentPage === 1,
                    false
                )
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

        renderPagination();
    });
});


<script src="/js/workflowTablePagination.js"></script>

<script src="/js/workflowTablePagination.js"></script>




/* =====================================================
   WORKFLOW TABLE PAGINATION
===================================================== */

.workflow-pagination {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    padding: 15px 20px;
    border-top: 1px solid #edf1f6;
    background: #ffffff;
}

.workflow-pagination-info {
    color: #8491a3;
    font-size: 11px;
}

.workflow-pagination-list {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
    margin: 0;
}

.workflow-pagination-list .page-link {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 33px;
    min-height: 33px;
    padding: 6px 10px;
    border: 1px solid #e5eaf1;
    border-radius: 6px !important;
    background: #ffffff;
    color: #64748b;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
}

.workflow-pagination-list .page-link:hover:not(:disabled) {
    border-color: #087bfa;
    background: #f0f6ff;
    color: #087bfa;
}

.workflow-pagination-list .page-item.active .page-link {
    border-color: #087bfa;
    background: #087bfa;
    color: #ffffff;
}

.workflow-pagination-list .page-link:disabled {
    background: #f8fafc;
    color: #c0c8d3;
    cursor: not-allowed;
}

@media (max-width: 576px) {
    .workflow-pagination {
        align-items: flex-start;
        flex-direction: column;
        padding: 13px 15px;
    }
}

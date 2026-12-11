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
            "pagination workflow-pagination-list unified-pagination";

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
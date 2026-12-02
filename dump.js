
let paginationHTML = "";

if (totalPages > 1) {
    const pageNumbers = new Set();

    // Selalu tampilkan halaman pertama dan terakhir.
    pageNumbers.add(1);
    pageNumbers.add(totalPages);

    // Tampilkan dua halaman sebelum dan sesudah halaman aktif.
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);

    for (let page = startPage; page <= endPage; page++) {
        pageNumbers.add(page);
    }

    const visiblePages = [...pageNumbers].sort((a, b) => a - b);

    paginationHTML = `
        <nav class="mt-4" aria-label="Document pagination">
            <ul class="pagination pagination-sm mb-0">
    `;

    // Tombol Previous
    paginationHTML += `
        <li class="page-item ${currentPage === 1 ? "disabled" : ""}">
            ${
                currentPage === 1
                    ? `<span class="page-link">&laquo;</span>`
                    : `<a class="page-link" href="/read_data?id=${id}&page=${currentPage - 1}">&laquo;</a>`
            }
        </li>
    `;

    let previousPage = 0;

    for (const page of visiblePages) {
        // Tampilkan titik-titik jika ada halaman yang dilewati.
        if (previousPage > 0 && page - previousPage > 1) {
            paginationHTML += `
                <li class="page-item disabled">
                    <span class="page-link">&hellip;</span>
                </li>
            `;
        }

        paginationHTML += `
            <li class="page-item ${page === currentPage ? "active" : ""}">
                <a class="page-link" href="/read_data?id=${id}&page=${page}">
                    ${page}
                </a>
            </li>
        `;

        previousPage = page;
    }

    // Tombol Next
    paginationHTML += `
        <li class="page-item ${currentPage === totalPages ? "disabled" : ""}">
            ${
                currentPage === totalPages
                    ? `<span class="page-link">&raquo;</span>`
                    : `<a class="page-link" href="/read_data?id=${id}&page=${currentPage + 1}">&raquo;</a>`
            }
        </li>
    `;

    paginationHTML += `
            </ul>
        </nav>
    `;
}

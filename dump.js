
function renderTable() {
    const totalItems = filteredRows.length;

    // Sembunyikan seluruh baris sebelum menampilkan hasil filter.
    rows.forEach(row => {
        row.hidden = true;
    });

    // Jika tidak ada hasil pencarian.
    if (totalItems === 0 && rows.length > 0) {
        if (!noResultsRow.isConnected) {
            tableBody.appendChild(noResultsRow);
        }

        tableInfo.textContent = "Showing 0 to 0 of 0 entries";
        renderPagination(0);
        return;
    }

    // Hapus pesan no-results jika hasil ditemukan kembali.
    if (noResultsRow.isConnected) {
        noResultsRow.remove();
    }

    const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);

    if (currentPage > totalPages) {
        currentPage = Math.max(1, totalPages);
    }

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = Math.min(
        startIndex + ITEMS_PER_PAGE,
        totalItems
    );

    // Tampilkan hanya baris yang sesuai dengan filter dan halaman.
    filteredRows
        .slice(startIndex, endIndex)
        .forEach((row, currentIdx) => {
            row.hidden = false;

            const indexSpan = row.cells[0].querySelector(".text-muted");

            if (indexSpan) {
                indexSpan.textContent = startIndex + currentIdx + 1;
            }

            tableBody.appendChild(row);
        });

    // Tangani kondisi database belum memiliki data.
    if (initialEmptyRow) {
        initialEmptyRow.hidden = filteredRows.length > 0;
    }

    if (totalItems > 0) {
        tableInfo.textContent =
            `Showing ${startIndex + 1} to ${endIndex} of ${totalItems} entries`;
    } else {
        tableInfo.textContent = "Showing 0 to 0 of 0 entries";
    }

    renderPagination(totalPages);
}

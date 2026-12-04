<th
    class="column-number sortable-header"
    data-sort="number"
    tabindex="0"
    role="button"
    aria-label="Sort by number"
    aria-sort="none"
>
    <div class="table-select-all">
        <input
            type="checkbox"
            id="check"
            class="check"
            aria-label="Select all rows"
        >
        <span>No. <span class="sort-icon">↕</span></span>
    </div>
</th>







rows.forEach((row, index) => {
    row.dataset.originalOrder = String(index);
});








case 'number':
    return Number(row.dataset.originalOrder);
    
    




function handleSort(event) {
    // Jangan menjalankan sorting ketika checkbox diklik.
    if (
        event &&
        event.target &&
        event.target.closest('input[type="checkbox"]')
    ) {
        return;
    }

    const columnType = header.dataset.sort;
    sortRows(columnType);
}

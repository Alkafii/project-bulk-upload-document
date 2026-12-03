
function filterIntegrations() {
    const searchQuery = searchInput.value
        .trim()
        .toLocaleLowerCase("id-ID");

    const selectedApi = apiFilter.value;

    const selectedUser = userFilter
        ? userFilter.value.trim().toLocaleLowerCase("id-ID")
        : "";

    filteredRows = rows.filter(row => {
        const searchableText = (row.dataset.search || "")
            .toLocaleLowerCase("id-ID");

        const rowApi = row.dataset.api || "";

        const matchesSearch = searchableText.includes(searchQuery);
        const matchesApi = !selectedApi ||
            rowApi.trim() === selectedApi.trim();
        const matchesUser = !selectedUser ||
            searchableText.includes(selectedUser);

        return matchesSearch && matchesApi && matchesUser;
    });

    clearButton.hidden = searchQuery.length === 0;

    // Update informasi filter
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
}

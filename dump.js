
<div class="dashboard-search mb-3 w-100">
    <div
        class="dashboard-search-input-wrap w-100"
        style="max-width: 100%;"
    >
        <span class="dashboard-search-icon" aria-hidden="true">
            ⌕
        </span>

        <input
            type="search"
            id="<%= searchInputId %>"
            class="form-control dashboard-search-input w-100"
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








<%- include('./partials/search.ejs', {
    searchInputId: 'integrationSearch',
    clearButtonId: 'clearIntegrationSearch',
    searchPlaceholder: 'Search partner, API name, or date...',
    searchAriaLabel: 'Search integration documents'
}) %>







<%- include('./partials/search.ejs', {
    searchInputId: 'apiSearch',
    clearButtonId: 'clearApiSearch',
    searchPlaceholder: 'Search API name...',
    searchAriaLabel: 'Search registered API names'
}) %>








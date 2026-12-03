tableRows += `<tr
    data-search="${escapeHTML(searchableValues.join(" "))}"
    data-api="${escapeHTML(item.api_name)}"
>


<div class="mb-3" style="max-width: 280px;">
    <select
        id="apiFilter"
        class="form-control"
        aria-label="Filter API Name"
    >
        <option value="">All API</option>
    </select>
</div>



<div class="d-flex justify-content-between align-items-center
            flex-wrap px-3 py-3">

    <small
        id="tableInfo"
        class="text-muted mb-2 mb-md-0"
    ></small>

    <nav
        id="paginationNav"
        aria-label="Integration table pagination"
    >
        <ul
            id="integrationPagination"
            class="pagination pagination-sm mb-0"
        ></ul>
    </nav>

</div>


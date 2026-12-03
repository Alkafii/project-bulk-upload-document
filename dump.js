<div class="d-flex w-100 upload-page" style="min-height: 100vh;">

    <%- include('./partials/sidebar.ejs') %>

    <main class="flex-fill p-5 overflow-auto">
        <div class="container-fluid px-0 upload-container">
        
        
        
        
        <div class="page-heading">
    <div>
        <span class="page-eyebrow">DOCUMENT MANAGEMENT</span>

        <h1 class="page-title">Integration Documents</h1>

        <p class="page-subtitle mb-0">
            View and manage documents for this integration.
        </p>
    </div>

    <div class="page-heading-actions">
        <% if (totalDocuments > 0) { %>
            <a
                href="/download_zip?id=<%= integration.id %>"
                class="btn btn-outline-primary"
            >
                <i class="fas fa-file-archive mr-1"></i>
                Download ZIP
            </a>
        <% } else { %>
            <button
                type="button"
                class="btn btn-outline-secondary"
                disabled
            >
                Download ZIP
            </button>
        <% } %>

        <a
            class="btn btn-primary"
            href="/update_data?id=<%= integration.id %>"
        >
            Edit
        </a>
    </div>
</div>








<div class="card border-0 shadow-sm">
    <div class="card-header bg-white font-weight-bold pt-4 px-4 border-0 pb-0">
        Uploaded Documents
    </div>

    <div class="card-body p-4 upload-card-body">
        <%- documentsHTML %>
        <%- paginationHTML %>
    </div>
</div>










 



<div class="d-flex w-100 upload-page" style="min-height: 100vh;">

    <%- include('./partials/sidebar.ejs') %>

    <main class="flex-fill p-5 overflow-auto">
        <div class="container-fluid px-0 upload-container">
        
        
        
        
        
        <div class="page-heading">
    <div>
        <span class="page-eyebrow">DOCUMENT MANAGEMENT</span>

        <h1 class="page-title">Edit Integration Documents</h1>

        <p class="page-subtitle mb-0">
            Update partner details and manage its uploaded documents.
        </p>
    </div>

    <div class="page-heading-actions">
        <a
            href="/read_data?id=<%= integration.id %>"
            class="upload-back-link"
        >
            <span aria-hidden="true">←</span>
            Back to Details
        </a>
    </div>
</div>


if (stages.length === 0) {
    return null;
}





const unassignedResult = await db.query(
    `
    SELECT
        id,
        document_name,
        original_filename,
        file_size
    FROM uploaded_documents
    WHERE upload_document_id = $1
    AND (
        $2::boolean = FALSE
        OR workflow_document_id IS NULL
    )
    ORDER BY id ASC
    `,
    [
        id,
        Boolean(workflowProgress)
    ]
);






<strong>
    ${workflowProgress ? "Dokumen Lainnya" : "Daftar Dokumen"}
</strong>





${workflowProgress
    ? "Dokumen yang belum terhubung dengan jenis dokumen pada workflow."
    : "Daftar seluruh dokumen yang tersimpan pada integrasi ini."}
    
    
    
    
    
    
    <% if (workflowProgress) { %>
    
    
    
    
    
    
    <% } else { %>

    <div class="card border-0 shadow-sm mb-4">
        <div class="card-header bg-white border-0 px-4 pt-4">
            <h5 class="workflow-heading mb-1">
                Integration Documents
            </h5>

            <p class="workflow-description mb-0">
                Daftar dokumen yang tersimpan pada integrasi ini.
            </p>
        </div>

        <div class="card-body p-4">
            <% if (unassignedDocumentsHTML) { %>
                <%- unassignedDocumentsHTML %>
            <% } else { %>
                <div class="text-center text-muted py-5">
                    <i class="fas fa-folder-open mb-3"
                       style="font-size: 30px;"></i>

                    <p class="mb-0">
                        Belum ada dokumen yang diunggah.
                    </p>
                </div>
            <% } %>
        </div>
    </div>

<% } %>









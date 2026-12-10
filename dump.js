const integration = await getIntegration(id, req);

if (!integration) {
    return res.status(404).send("Data integrasi tidak ditemukan.");
}

const workflowProgress =
    await getIntegrationWorkflowProgress(id);
    
    
    
    


const activeStage = workflowProgress
    ? workflowProgress.activeStage
    : null;

const workflowDocumentTypes = activeStage
    ? activeStage.documents.map(document => ({
        id: document.id,
        name: document.name,
        isRequired: document.isRequired
    }))
    : [];
    
    
    
    
    
    
    
if (workflowProgress) {
    for (const stage of workflowProgress.stages) {
    
    
    
    
    

const unassignedDocuments = workflowProgress
    ? documents.filter(
        doc => !assignedFileIds.has(String(doc.id))
    )
    : documents;
    
    
    
    
    


<strong>
    ${workflowProgress
        ? "Dokumen Lainnya"
        : "Daftar Dokumen"}
</strong>

<small>
    ${workflowProgress
        ? `${unassignedDocuments.length} file belum terhubung dengan workflow`
        : `${unassignedDocuments.length} dokumen tersimpan`}
</small>







<p class="workflow-description mb-0">
    <% if (workflowProgress) { %>
        Dokumen yang sudah tersimpan dan dikelompokkan berdasarkan tahapan workflow.
    <% } else { %>
        Dokumen yang sudah tersimpan pada integrasi ini.
    <% } %>
</p>
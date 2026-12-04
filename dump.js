const integration = await getIntegration(id, req);

if (!integration) {
    return res.status(404).send(
        "Data integrasi tidak ditemukan."
    );
}

const workflowProgress =
    await getIntegrationWorkflowProgress(id);
    
    

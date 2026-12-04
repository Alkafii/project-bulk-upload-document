const integration = await getIntegration(id, req);

if (!integration) {
  return res.status(404).send("Data integrasi tidak ditemukan.");
}




const integration = await getIntegration(id, req);

if (!integration) {
  return res.status(404).send("Data integrasi tidak ditemukan.");
}

// Ambil progres workflow integrasi
const workflowProgress =
  await getIntegrationWorkflowProgress(id);



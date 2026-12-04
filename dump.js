const integrationId = integrationResult.rows[0].id;

// ==========================================
// CREATE WORKFLOW SNAPSHOT
// ==========================================

// 1. Salin stage aktif ke snapshot integrasi
const stageSnapshotResult = await client.query(
    `
    INSERT INTO integration_workflow_stages (
        upload_document_id,
        workflow_stage_id,
        stage_name_snapshot,
        stage_order_snapshot
    )
    SELECT
        $1,
        ws.id,
        ws.name,
        ws.stage_order
    FROM workflow_stages ws
    WHERE ws.is_active = TRUE
    ORDER BY ws.stage_order
    RETURNING id
    `,
    [integrationId]
);

if (stageSnapshotResult.rowCount === 0) {
    throw new Error(
        "Belum ada tahapan workflow yang aktif. Hubungi administrator."
    );
}

// 2. Salin document type aktif ke snapshot masing-masing stage
await client.query(
    `
    INSERT INTO integration_workflow_documents (
        integration_workflow_stage_id,
        workflow_document_type_id,
        document_name_snapshot,
        is_required_snapshot
    )
    SELECT
        iws.id,
        wdt.id,
        wdt.document_name,
        wdt.is_required
    FROM integration_workflow_stages iws
    JOIN workflow_document_types wdt
        ON wdt.stage_id = iws.workflow_stage_id
    WHERE iws.upload_document_id = $1
      AND wdt.is_active = TRUE
    `,
    [integrationId]
);

// ==========================================
// UPLOAD DOCUMENT FILES
// ==========================================

for (let i = 0; i < files.length; i++) {









SELECT *
FROM integration_workflow_stages
ORDER BY upload_document_id, stage_order_snapshot;




SELECT
    iws.upload_document_id,
    iws.stage_name_snapshot,
    iwd.document_name_snapshot,
    iwd.is_required_snapshot
FROM integration_workflow_stages iws
JOIN integration_workflow_documents iwd
    ON iwd.integration_workflow_stage_id = iws.id
ORDER BY
    iws.upload_document_id,
    iws.stage_order_snapshot,
    iwd.id;

SELECT
    id,
    name,
    api_name,
    folder_name,
    user_id,
    created_at
FROM upload_document
WHERE id = 601;



SELECT
    ud.id,
    ud.upload_document_id,
    ud.document_name,
    ud.original_filename,
    ud.workflow_document_id,
    iwd.document_name_snapshot,
    iws.stage_name_snapshot
FROM uploaded_documents ud
LEFT JOIN integration_workflow_documents iwd
    ON iwd.id = ud.workflow_document_id
LEFT JOIN integration_workflow_stages iws
    ON iws.id = iwd.integration_workflow_stage_id
WHERE ud.upload_document_id = 601
ORDER BY ud.id;




SELECT
    iws.id AS stage_snapshot_id,
    iws.stage_name_snapshot,
    iws.stage_order_snapshot,
    iwd.id AS workflow_document_id,
    iwd.document_name_snapshot,
    iwd.is_required_snapshot
FROM integration_workflow_stages iws
LEFT JOIN integration_workflow_documents iwd
    ON iwd.integration_workflow_stage_id = iws.id
WHERE iws.upload_document_id = 601
ORDER BY
    iws.stage_order_snapshot,
    iwd.id;


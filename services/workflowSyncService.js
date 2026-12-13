import { getWIBTimestamp } from "../utils/dateTime.js";

/**
 * Menyamakan snapshot workflow seluruh integrasi dengan konfigurasi master.
 * ID snapshot dipertahankan agar file yang sudah diunggah tetap terhubung.
 */
export async function syncWorkflowConfigToIntegrations(client) {
    const stagesResult = await client.query(`
        SELECT id, name, stage_order, is_active
        FROM workflow_stages
        ORDER BY stage_order ASC
    `);

    const documentsResult = await client.query(`
        SELECT id, stage_id, document_name, is_required, is_active
        FROM workflow_document_types
        ORDER BY stage_id ASC, id ASC
    `);

    const integrationsResult = await client.query(`
        SELECT ud.id
        FROM upload_document ud
        WHERE EXISTS (
            SELECT 1
            FROM integration_workflow_stages iws
            WHERE iws.upload_document_id = ud.id
        )
        ORDER BY ud.id ASC
    `);

    const stages = stagesResult.rows;
    const documents = documentsResult.rows;
    const integrations = integrationsResult.rows;
    const timestamp = getWIBTimestamp();

    for (const integration of integrations) {
        const integrationId = integration.id;

        const existingStagesResult = await client.query(`
            SELECT id, workflow_stage_id
            FROM integration_workflow_stages
            WHERE upload_document_id = $1
        `, [integrationId]);

        const stageSnapshots = new Map(
            existingStagesResult.rows.map(row => [
                String(row.workflow_stage_id),
                row
            ])
        );

        // Geser urutan sementara untuk menghindari benturan UNIQUE saat reorder.
        const offset = stages.length + 1000;

        if (existingStagesResult.rows.length > 0) {
            await client.query(`
                UPDATE integration_workflow_stages
                SET stage_order_snapshot = stage_order_snapshot + $1
                WHERE upload_document_id = $2
            `, [offset, integrationId]);
        }

        for (const stage of stages) {
            const existing = stageSnapshots.get(String(stage.id));

            if (existing) {
                await client.query(`
                    UPDATE integration_workflow_stages
                    SET
                        stage_name_snapshot = $1,
                        stage_order_snapshot = $2
                    WHERE id = $3
                `, [
                    stage.name,
                    stage.stage_order,
                    existing.id
                ]);
            } else {
                const inserted = await client.query(`
                    INSERT INTO integration_workflow_stages (
                        upload_document_id,
                        workflow_stage_id,
                        stage_name_snapshot,
                        stage_order_snapshot
                    )
                    VALUES ($1, $2, $3, $4)
                    RETURNING id
                `, [
                    integrationId,
                    stage.id,
                    stage.name,
                    stage.stage_order
                ]);

                stageSnapshots.set(String(stage.id), {
                    id: inserted.rows[0].id,
                    workflow_stage_id: stage.id
                });
            }
        }

        // Ambil ulang ID stage snapshot setelah sinkronisasi.
        const refreshedStagesResult = await client.query(`
            SELECT id, workflow_stage_id
            FROM integration_workflow_stages
            WHERE upload_document_id = $1
        `, [integrationId]);

        const refreshedStageMap = new Map(
            refreshedStagesResult.rows.map(row => [
                String(row.workflow_stage_id),
                row
            ])
        );

        const existingDocumentsResult = await client.query(`
            SELECT
                id,
                integration_workflow_stage_id,
                workflow_document_type_id
            FROM integration_workflow_documents
            WHERE integration_workflow_stage_id IN (
                SELECT id
                FROM integration_workflow_stages
                WHERE upload_document_id = $1
            )
        `, [integrationId]);

        const documentSnapshots = new Map(
            existingDocumentsResult.rows
                .filter(row => row.workflow_document_type_id !== null)
                .map(row => [
                    String(row.workflow_document_type_id),
                    row
                ])
        );

        for (const document of documents) {
            const targetStage = refreshedStageMap.get(
                String(document.stage_id)
            );

            if (!targetStage) {
                continue;
            }

            const existing = documentSnapshots.get(
                String(document.id)
            );

            if (existing) {
                await client.query(`
                    UPDATE integration_workflow_documents
                    SET
                        integration_workflow_stage_id = $1,
                        document_name_snapshot = $2,
                        is_required_snapshot = $3
                    WHERE id = $4
                `, [
                    targetStage.id,
                    document.document_name,
                    document.is_required,
                    existing.id
                ]);
            } else {
                await client.query(`
                    INSERT INTO integration_workflow_documents (
                        integration_workflow_stage_id,
                        workflow_document_type_id,
                        document_name_snapshot,
                        is_required_snapshot
                    )
                    VALUES ($1, $2, $3, $4)
                    ON CONFLICT (
                        integration_workflow_stage_id,
                        document_name_snapshot
                    )
                    DO UPDATE SET
                        workflow_document_type_id = COALESCE(
                            integration_workflow_documents.workflow_document_type_id,
                            EXCLUDED.workflow_document_type_id
                        ),
                        is_required_snapshot = EXCLUDED.is_required_snapshot
                `, [
                    targetStage.id,
                    document.id,
                    document.document_name,
                    document.is_required
                ]);
            }
        }
    }

    return {
        integrationsUpdated: integrations.length,
        stagesSynchronized: stages.length,
        documentsSynchronized: documents.length,
        updatedAt: timestamp
    };
}

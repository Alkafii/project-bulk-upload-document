
import db from "../config/database.js";

/**
 * Mengambil progres workflow sebuah integrasi.
 *
 * Status dihitung dari:
 * - Snapshot tahapan integrasi
 * - Snapshot jenis dokumen
 * - File yang terhubung ke setiap jenis dokumen
 *
 * Tidak ada status yang disimpan atau diubah di database.
 */
export async function getIntegrationWorkflowProgress(integrationId) {
    if (
        !Number.isSafeInteger(Number(integrationId)) ||
        Number(integrationId) <= 0
    ) {
        throw new Error("ID integrasi tidak valid.");
    }

    // 1. Ambil seluruh tahapan dan jenis dokumen dari snapshot.
    const documentResult = await db.query(
        `
        SELECT
            iws.id AS stage_id,
            iws.stage_name_snapshot AS stage_name,
            iws.stage_order_snapshot AS stage_order,

            iwd.id AS workflow_document_id,
            iwd.document_name_snapshot AS document_name,
            iwd.is_required_snapshot AS is_required,

            COUNT(ud.id)::int AS uploaded_file_count

        FROM integration_workflow_stages iws

        LEFT JOIN integration_workflow_documents iwd
            ON iwd.integration_workflow_stage_id = iws.id

        LEFT JOIN uploaded_documents ud
            ON ud.workflow_document_id = iwd.id

        WHERE iws.upload_document_id = $1

        GROUP BY
            iws.id,
            iws.stage_name_snapshot,
            iws.stage_order_snapshot,
            iwd.id,
            iwd.document_name_snapshot,
            iwd.is_required_snapshot

        ORDER BY
            iws.stage_order_snapshot ASC,
            iwd.id ASC
        `,
        [integrationId]
    );

    // 2. Susun data tahapan dan jenis dokumen.
    const stagesMap = new Map();

    for (const row of documentResult.rows) {
        if (!stagesMap.has(row.stage_id)) {
            stagesMap.set(row.stage_id, {
                id: row.stage_id,
                name: row.stage_name,
                order: Number(row.stage_order),
                documents: [],
                totalRequired: 0,
                completedRequired: 0,
                status: "PENDING"
            });
        }

        // Stage tetap dibuat meskipun belum memiliki jenis dokumen.
        if (row.workflow_document_id === null) {
            continue;
        }

        const stage = stagesMap.get(row.stage_id);

        const document = {
            id: row.workflow_document_id,
            name: row.document_name,
            isRequired: row.is_required,
            uploadedFileCount: Number(row.uploaded_file_count),
            isComplete: Number(row.uploaded_file_count) > 0,
            files: []
        };

        stage.documents.push(document);

        if (document.isRequired) {
            stage.totalRequired++;

            if (document.isComplete) {
                stage.completedRequired++;
            }
        }
    }

    const stages = [...stagesMap.values()];

    // 3. Ambil detail file untuk setiap jenis dokumen.
    const workflowDocumentIds = stages.flatMap(stage =>
        stage.documents.map(document => document.id)
    );

    if (workflowDocumentIds.length > 0) {
        const filesResult = await db.query(
            `
            SELECT
                id,
                workflow_document_id,
                original_filename,
                stored_filename,
                mime_type,
                file_size,
                created_at

            FROM uploaded_documents

            WHERE workflow_document_id = ANY($1::bigint[])

            ORDER BY id ASC
            `,
            [workflowDocumentIds]
        );

        const documentsMap = new Map();

        for (const stage of stages) {
            for (const document of stage.documents) {
                documentsMap.set(
                    String(document.id),
                    document
                );
            }
        }

        for (const file of filesResult.rows) {
            const document = documentsMap.get(
                String(file.workflow_document_id)
            );

            if (document) {
                document.files.push(file);
            }
        }
    }

    // 4. Tentukan tahapan aktif berdasarkan kelengkapan dokumen.
    let activeStageIndex = -1;

    for (let i = 0; i < stages.length; i++) {
        const stage = stages[i];

        const isStageComplete =
            stage.completedRequired === stage.totalRequired;

        if (!isStageComplete) {
            activeStageIndex = i;
            break;
        }
    }

    // 5. Tentukan status masing-masing tahapan.
    for (let i = 0; i < stages.length; i++) {
        if (activeStageIndex === -1 || i < activeStageIndex) {
            stages[i].status = "COMPLETED";
        } else if (i === activeStageIndex) {
            stages[i].status = "IN_PROGRESS";
        } else {
            stages[i].status = "PENDING";
        }
    }

    // 6. Hitung progres keseluruhan.
    const totalRequired = stages.reduce(
        (total, stage) => total + stage.totalRequired,
        0
    );

    const completedRequired = stages.reduce(
        (total, stage) => total + stage.completedRequired,
        0
    );

    const overallPercent = totalRequired === 0
        ? 100
        : Math.round(
            (completedRequired / totalRequired) * 100
        );

    const isCompleted = activeStageIndex === -1;

    return {
        stages,

        activeStage: isCompleted
            ? null
            : stages[activeStageIndex],

        overallStatus: isCompleted
            ? "COMPLETED"
            : "IN_PROGRESS",

        overallPercent,

        totalRequired,
        completedRequired,

        isCompleted
    };
}










if (stages.length === 0) {
    throw new Error(
        "Snapshot workflow untuk integrasi ini tidak ditemukan."
    );
}







node --check services/workflowService.js

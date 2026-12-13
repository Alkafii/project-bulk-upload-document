import db from "../config/database.js";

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
            ws.name AS stage_name,
            ws.stage_order AS stage_order,

            iwd.id AS workflow_document_id,
            COALESCE(wdt.document_name, iwd.document_name_snapshot) AS document_name,
            COALESCE(wdt.is_required, iwd.is_required_snapshot) AS is_required,

            COUNT(ud.id)::int AS uploaded_file_count

        FROM integration_workflow_stages iws

        INNER JOIN workflow_stages ws
            ON ws.id = iws.workflow_stage_id
           AND ws.is_active = TRUE

        LEFT JOIN integration_workflow_documents iwd
            ON iwd.integration_workflow_stage_id = iws.id

        LEFT JOIN workflow_document_types wdt
            ON wdt.id = iwd.workflow_document_type_id

        LEFT JOIN uploaded_documents ud
            ON ud.workflow_document_id = iwd.id

        WHERE iws.upload_document_id = $1
          AND (
              iwd.id IS NULL
              OR iwd.workflow_document_type_id IS NULL
              OR wdt.is_active = TRUE
          )

        GROUP BY
            iws.id,
            ws.name,
            ws.stage_order,
            iwd.id,
            wdt.document_name,
            iwd.document_name_snapshot,
            wdt.is_required,
            iwd.is_required_snapshot

        ORDER BY
            iws.stage_order_snapshot ASC,
            iwd.id ASC
        `,
        [integrationId]
    );

    // 2. Susun tahapan dan hitung progres berdasarkan jenis dokumen.
    // Satu jenis dokumen dihitung selesai jika minimal satu file sudah diunggah.
    // Upload file berulang pada jenis yang sama tidak menambah persentase.
    const stagesMap = new Map();

    for (const row of documentResult.rows) {
        if (!stagesMap.has(row.stage_id)) {
            stagesMap.set(row.stage_id, {
                id: row.stage_id,
                name: row.stage_name,
                order: Number(row.stage_order),
                documents: [],
                totalDocuments: 0,
                uploadedDocuments: 0,
                status: "PENDING"
            });
        }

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
        stage.totalDocuments++;

        if (document.isComplete) {
            stage.uploadedDocuments++;
        }
    }

    const stages = [...stagesMap.values()];

    if (stages.length === 0) {
        return null;
    }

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
                documentsMap.set(String(document.id), document);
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

    // 4. Tentukan tahapan aktif berdasarkan jumlah jenis dokumen yang terisi.
    let activeStageIndex = -1;

    for (let i = 0; i < stages.length; i++) {
        const stage = stages[i];

        if (
            stage.totalDocuments > 0 &&
            stage.uploadedDocuments < stage.totalDocuments
        ) {
            activeStageIndex = i;
            break;
        }
    }

    // 5. Status tahapan mengikuti urutan workflow.
    for (let i = 0; i < stages.length; i++) {
        if (activeStageIndex === -1 || i < activeStageIndex) {
            stages[i].status = "COMPLETED";
        } else if (i === activeStageIndex) {
            stages[i].status = "IN_PROGRESS";
        } else {
            stages[i].status = "PENDING";
        }
    }

    // 6. Persentase konsisten: jenis dokumen yang sudah memiliki file / total jenis dokumen.
    const totalDocuments = stages.reduce(
        (total, stage) => total + stage.totalDocuments,
        0
    );

    const uploadedDocuments = stages.reduce(
        (total, stage) => total + stage.uploadedDocuments,
        0
    );

    const overallPercent = totalDocuments === 0
        ? 0
        : Math.round((uploadedDocuments / totalDocuments) * 100);

    const isCompleted =
        totalDocuments > 0 && uploadedDocuments === totalDocuments;

    return {
        stages,
        activeStage: isCompleted || activeStageIndex === -1
            ? null
            : stages[activeStageIndex],
        overallStatus: isCompleted ? "COMPLETED" : "IN_PROGRESS",
        overallPercent,
        totalDocuments,
        uploadedDocuments,
        totalRequired: totalDocuments,
        completedRequired: uploadedDocuments,
        isCompleted
    };
}
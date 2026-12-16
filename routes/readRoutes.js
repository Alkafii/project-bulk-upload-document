import express from "express";
import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";
import { timingSafeEqual } from "node:crypto";

import upload from "../middleware/upload.js";
import { getWIBTimestamp } from "../utils/dateTime.js";

import {
    getIntegrationWorkflowProgress
} from "../services/workflowService.js";

import {
    getSafeStoragePath,
    removeStoragePath
} from "../services/storageService.js";

import {
    checkAuth,
    text,
    cleanupTemporaryFiles,
    validateUploadBatch,
    writeUploadedFile,
    insertDocument,
    getIntegration,
    getUploadConfig,
    getUploadMessage
} from "./shared.js";

const router = express.Router();

router.get("/read_data", checkAuth, async (req, res) => {
  try {
    const id = Number(req.query.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).send("ID integrasi tidak valid.");
    }

    const integration = await getIntegration(id, req);

    if (!integration) {
      return res.status(404).send("Data integrasi tidak ditemukan.");
    }

    const stageResult = await db.query(
      `
      SELECT
        iws.id,
        iws.workflow_stage_id,
        ws.name,
        ws.stage_order
      FROM integration_workflow_stages iws
      INNER JOIN workflow_stages ws
        ON ws.id = iws.workflow_stage_id
       AND ws.is_active = TRUE
      WHERE iws.upload_document_id = $1
      ORDER BY ws.stage_order ASC
      `,
      [id]
    );

    const stages = stageResult.rows.map(stage => ({
      ...stage,
      documents: []
    }));
    
    const stageMap = new Map(
      stages.map(stage => [String(stage.id), stage])
    );

    if (stages.length > 0) {
      const documentResult = await db.query(
        `
        SELECT
          iwd.id AS workflow_document_id,
          iwd.integration_workflow_stage_id,
          COALESCE(wdt.document_name, iwd.document_name_snapshot) AS document_name,
          ud.id AS file_id,
          ud.original_filename,
          ud.file_size,
          ud.created_at
        FROM integration_workflow_documents iwd
        JOIN integration_workflow_stages iws
          ON iws.id = iwd.integration_workflow_stage_id
        JOIN workflow_stages ws
          ON ws.id = iws.workflow_stage_id
         AND ws.is_active = TRUE
        LEFT JOIN workflow_document_types wdt
          ON wdt.id = iwd.workflow_document_type_id
        LEFT JOIN uploaded_documents ud
          ON ud.workflow_document_id = iwd.id
        WHERE iws.upload_document_id = $1
          AND (
            iwd.workflow_document_type_id IS NULL
            OR wdt.is_active = TRUE
          )
        ORDER BY ws.stage_order ASC, iwd.id ASC, ud.id ASC
        `,
        [id]
      );

      const documentMap = new Map();
      
      for (const row of documentResult.rows) {
        const stage = stageMap.get(String(row.integration_workflow_stage_id));
        if (!stage) continue;

        let document = documentMap.get(String(row.workflow_document_id));

        if (!document) {
          document = {
            id: row.workflow_document_id,
            name: row.document_name,
            files: []
          };
          documentMap.set(String(row.workflow_document_id), document);
          stage.documents.push(document);
        }

        if (row.file_id) {
          document.files.push({
            id: row.file_id,
            original_filename: row.original_filename,
            file_size: Number(row.file_size),
            created_at: row.created_at
          });
        }
      }
    }

    const workflowProgress = await getIntegrationWorkflowProgress(id);
    
    let totalWorkflowFiles = 0;
    let latestProgress = null;

    for (const stage of stages) {
      stage.fileCount = stage.documents.reduce(
        (total, document) => total + document.files.length,
        0
      );
      stage.documentCount = stage.documents.filter(
        document => document.files.length > 0
      ).length;
      stage.hasProgress = stage.fileCount > 0;

      totalWorkflowFiles += stage.fileCount;

      for (const document of stage.documents) {
        for (const file of document.files) {
          const timestamp = new Date(file.created_at).getTime();

          if (
            !latestProgress ||
            (Number.isFinite(timestamp) && timestamp > latestProgress.timestamp)
          ) {
            latestProgress = {
              stageName: stage.name,
              documentName: document.name,
              fileName: file.original_filename,
              createdAt: file.created_at,
              timestamp: Number.isFinite(timestamp) ? timestamp : 0
            };
          }
        }
      }
    }

    const progressPercent = workflowProgress?.overallPercent ?? 0;
    const totalWorkflowDocuments = workflowProgress?.totalDocuments ?? 0;
    const uploadedWorkflowDocuments = workflowProgress?.uploadedDocuments ?? 0;
    
    const currentStage = workflowProgress?.activeStage
      ? {
          name: workflowProgress.activeStage.name,
          status: "IN_PROGRESS",
          statusLabel: "In Progress"
        }
      : workflowProgress?.isCompleted
        ? {
            name: "All Stages Completed",
            status: "COMPLETED",
            statusLabel: "Completed"
          }
        : {
            name: "Not Started",
            status: "PENDING",
            statusLabel: "Pending"
          };

    const legacyDocumentsResult = stages.length === 0
      ? await db.query(
          `
          SELECT id, document_name, original_filename, file_size
          FROM uploaded_documents
          WHERE upload_document_id = $1
          ORDER BY id ASC
          `,
          [id]
        )
      : { rows: [] };

    const documentTypesResult = await db.query(
      `
      SELECT id, stage_id, document_name
      FROM workflow_document_types
      WHERE is_active = TRUE
      ORDER BY id ASC
      `
    );

    const documentTypesByStage = {};
    for (const item of documentTypesResult.rows) {
      const key = String(item.stage_id);
      if (!documentTypesByStage[key]) documentTypesByStage[key] = [];
      documentTypesByStage[key].push(item);
    }

    const summaryResult = await db.query(
      `
      SELECT
        COUNT(*)::int AS total_documents,
        COALESCE(SUM(file_size), 0)::bigint AS total_file_size
      FROM uploaded_documents
      WHERE upload_document_id = $1
      `,
      [id]
    );

    let uploadLimits = null;

    try {
      const uploadConfig = await getUploadConfig();

      uploadLimits = {
        allowedExtensions: uploadConfig.allowedExtensions,
        allowedAccept: uploadConfig.allowedAccept,
        allowedFormatLabel: uploadConfig.allowedFormatLabel,
        maxMB: uploadConfig.maxMB,
        maxFileSize: uploadConfig.maxFileSize
      };
    } catch (configError) {
      console.error(
        "GET /read_data: gagal membaca konfigurasi upload:",
        configError
      );
    }

    return res.render("read_data.ejs", {
      integration,
      uploadLimits,
      stages,
      documentTypesByStage,
      totalDocuments: Number(summaryResult.rows[0].total_documents),
      totalSize: (
        Number(summaryResult.rows[0].total_file_size) / (1024 * 1024)
      ).toFixed(2),
      hasWorkflow: stages.length > 0,
      progressSummary: {
        totalStages: stages.length,
        totalDocuments: totalWorkflowDocuments,
        uploadedDocuments: uploadedWorkflowDocuments,
        totalFiles: totalWorkflowFiles,
        progressPercent,
        currentStage
      },
      legacyDocuments: legacyDocumentsResult.rows,
      successMessage: req.flash("success")[0] || "",
      errorMessage: req.flash("error")[0] || ""
    });
  } catch (err) {
    console.error("GET /read_data error:", err);
    return res.status(500).send("Gagal membaca data integrasi.");
  }
});


async function verifyReadDataUploadCsrf(req, res, next) {
    const submittedToken = req.body?._csrf;
    const sessionToken = req.session?.csrfToken;

    const integrationId = Number(req.body?.integrationId);
    const redirectUrl =
        Number.isSafeInteger(integrationId) && integrationId > 0
            ? `/read_data?id=${integrationId}`
            : "/";

    let valid = false;

    if (
        typeof submittedToken === "string" &&
        typeof sessionToken === "string"
    ) {
        const submittedBuffer = Buffer.from(submittedToken);
        const sessionBuffer = Buffer.from(sessionToken);

        valid =
            submittedBuffer.length === sessionBuffer.length &&
            timingSafeEqual(submittedBuffer, sessionBuffer);
    }

    if (valid) {
        return next();
    }

    await cleanupTemporaryFiles(req.files || []);

    req.flash(
        "error",
        "Token keamanan tidak valid. Silakan muat ulang halaman."
    );

    return res.redirect(redirectUrl);
}

router.post(
  "/read_data/upload",
  checkAuth,
  upload.array("documentFile", 1),
  verifyReadDataUploadCsrf,
  async (req, res) => {
    const files = req.files || [];
    let client;
    let transactionStarted = false;
    let storedPath = null;

    try {
      const integrationId = Number(req.body.integrationId);
      const stageSnapshotId = Number(req.body.stageId);
      const rawDocumentTypeId = String(req.body.documentTypeId || "");
      const documentTypeId = rawDocumentTypeId === "custom"
        ? null
        : Number(rawDocumentTypeId);
      const customDocumentName = text(req.body.customDocumentName, 255);

      if (!Number.isSafeInteger(integrationId) || integrationId <= 0) {
        throw new Error("ID integrasi tidak valid.");
      }

      const integration = await getIntegration(integrationId, req);
      if (!integration) {
        throw new Error("Data integrasi tidak ditemukan atau akses ditolak.");
      }

      if (files.length === 0) {
        throw new Error(getUploadMessage("noFileSelected"));
      }

      if (files.length !== 1) {
        throw new Error("Pilih tepat satu file untuk setiap proses upload.");
      }

      await validateUploadBatch(files, req.uploadConfig);

      if (!Number.isSafeInteger(stageSnapshotId) || stageSnapshotId <= 0) {
        throw new Error("Tahapan integrasi tidak valid.");
      }

      if (
        rawDocumentTypeId !== "custom" &&
        (!Number.isSafeInteger(documentTypeId) || documentTypeId <= 0)
      ) {
        throw new Error("Jenis dokumen wajib dipilih.");
      }

      if (rawDocumentTypeId === "custom" && !customDocumentName) {
        throw new Error("Nama dokumen wajib diisi untuk dokumen lainnya.");
      }

      const stageResult = await db.query(
        `
        SELECT id, workflow_stage_id
        FROM integration_workflow_stages
        WHERE id = $1 AND upload_document_id = $2
        `,
        [stageSnapshotId, integrationId]
      );

      const stage = stageResult.rows[0];
      if (!stage) throw new Error("Tahapan tidak ditemukan pada integrasi ini.");

      let selectedType = null;

      if (rawDocumentTypeId !== "custom") {
        const typeResult = await db.query(
          `
          SELECT id, document_name
          FROM workflow_document_types
          WHERE id = $1
            AND stage_id = $2
            AND is_active = TRUE
          `,
          [documentTypeId, stage.workflow_stage_id]
        );

        selectedType = typeResult.rows[0];
        if (!selectedType) {
          throw new Error("Jenis dokumen tidak sesuai dengan tahapan yang dipilih.");
        }
      }

      const displayName = customDocumentName ||
        selectedType?.document_name ||
        "";
      const folderPath = getSafeStoragePath(integration.folder_name);
      await fs.mkdir(folderPath, { recursive: true });

      client = await db.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      let workflowDocumentId = null;

      if (documentTypeId !== null) {
        const existingWorkflowDocument = await client.query(
          `
          SELECT id
          FROM integration_workflow_documents
          WHERE integration_workflow_stage_id = $1
            AND workflow_document_type_id = $2
          ORDER BY id ASC
          LIMIT 1
          `,
          [stageSnapshotId, documentTypeId]
        );

        workflowDocumentId =
          existingWorkflowDocument.rows[0]?.id ?? null;
      }

      if (workflowDocumentId === null) {
        const snapshotName = selectedType?.document_name || displayName;

        const workflowDocumentResult = await client.query(
          `
          INSERT INTO integration_workflow_documents (
            integration_workflow_stage_id,
            workflow_document_type_id,
            document_name_snapshot,
            is_required_snapshot
          )
          VALUES ($1, $2, $3, FALSE)
          ON CONFLICT (
            integration_workflow_stage_id,
            document_name_snapshot
          )
          DO UPDATE SET
            workflow_document_type_id = COALESCE(
              integration_workflow_documents.workflow_document_type_id,
              EXCLUDED.workflow_document_type_id
            )
          RETURNING id
          `,
          [stageSnapshotId, documentTypeId, snapshotName]
        );

        workflowDocumentId = workflowDocumentResult.rows[0].id;
      }

      const metadata = await writeUploadedFile(files[0], folderPath);
      storedPath = path.join(folderPath, metadata.stored_filename);

      await insertDocument(
        client,
        integrationId,
        metadata,
        displayName,
        workflowDocumentId
      );

      await client.query(
        `
        UPDATE upload_document
        SET updated_at = $1
        WHERE id = $2
        `,
        [getWIBTimestamp(), integrationId]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      req.flash("success", `Dokumen "${displayName}" berhasil ditambahkan.`);
      return res.redirect(`/read_data?id=${integrationId}`);
    } catch (err) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK").catch(rollbackError => {
          console.error("Gagal melakukan rollback:", rollbackError);
        });
        transactionStarted = false;
      }

      if (storedPath) {
        await removeStoragePath(storedPath).catch(cleanupError => {
          console.error("Gagal membersihkan file upload:", cleanupError);
        });
      }

      console.error("POST /read_data/upload error:", err);
      req.flash("error", err.message || "Gagal mengunggah dokumen.");
      const fallbackId = Number(req.body.integrationId);
      return res.redirect(
        Number.isSafeInteger(fallbackId) && fallbackId > 0
          ? `/read_data?id=${fallbackId}`
          : "/"
      );
    } finally {
      await cleanupTemporaryFiles(files);
      client?.release();
    }
  }
);

export default router;

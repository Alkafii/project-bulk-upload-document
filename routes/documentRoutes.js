import express from "express";
import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";
import * as archiver from "archiver";
import { randomUUID, timingSafeEqual } from "node:crypto";

import upload from "../middleware/upload.js";
import { getWIBTimestamp } from "../utils/dateTime.js";

import {
    getIntegrationWorkflowProgress
} from "../services/workflowService.js";

import {
    STORAGE_ROOT,
    checkAuth,
    text,
    safeOriginalName,
    ensureArray,
    cleanupTemporaryFiles,
    validateFileSignatures,
    validateUploadBatch,
    writeUploadedFile,
    insertDocument,
    escapeHTML,
    getIntegration,
    flashError,
    getUploadConfig,
    UPLOAD_MESSAGES,
    getUploadMessage
} from "./shared.js";

const router = express.Router();

function getSafeStoragePath(...segments) {
    const absolutePath = path.resolve(STORAGE_ROOT, ...segments);
    const relativePath = path.relative(STORAGE_ROOT, absolutePath);

    if (
        !relativePath ||
        relativePath.startsWith("..") ||
        path.isAbsolute(relativePath)
    ) {
        throw new Error("Lokasi file di luar direktori storage.");
    }

    return absolutePath;
}

async function removeStoragePath(targetPath, recursive = false) {
    await fs.rm(targetPath, {
        recursive,
        force: true,
        maxRetries: 10,
        retryDelay: 300
    });
}

async function restoreQuarantinedPaths(items = []) {
    for (const item of [...items].reverse()) {
        try {
            await fs.rename(item.quarantinePath, item.originalPath);
        } catch (error) {
            if (error.code !== "ENOENT") {
                console.error(
                    "GAGAL MEMULIHKAN FILE DARI KARANTINA:",
                    item,
                    error
                );
            }
        }
    }
}

router.get("/upload", checkAuth, async (req, res) => {
    try {
        const config = await getUploadConfig();

        const apiResult = await db.query(
            "SELECT id, api_name FROM api_name ORDER BY id ASC"
        );

        let rowsData = "";

        for (const item of apiResult.rows) {
            rowsData += `<option value="${escapeHTML(item.api_name)}">${escapeHTML(item.api_name)}</option>`;
        }

        const stageResult = await db.query(
            `
            SELECT ws.id, ws.name, ws.stage_order
            FROM workflow_stages ws
            WHERE ws.is_active = TRUE
              AND EXISTS (
                  SELECT 1
                  FROM workflow_document_types wdt
                  WHERE wdt.stage_id = ws.id
                    AND wdt.is_active = TRUE
              )
            ORDER BY ws.stage_order ASC
            LIMIT 1
            `
        );

        if (stageResult.rows.length === 0) {
            throw new Error("Belum ada tahapan workflow yang aktif.");
        }

        const firstStage = stageResult.rows[0];

        const documentResult = await db.query(
            `
            SELECT id, document_name, is_required
            FROM workflow_document_types
            WHERE stage_id = $1
              AND is_active = TRUE
            ORDER BY id ASC
            `,
            [firstStage.id]
        );

        if (documentResult.rows.length === 0) {
            throw new Error(
                "Belum ada jenis dokumen aktif pada stage pertama."
            );
        }

        return res.render("upload.ejs", {
            successMessage: req.flash("success")[0] || "",
            errorMessage: req.flash("error")[0] || "",
            maxMB: config.maxMB,
            maxFiles: config.maxFiles,
            maxTotalMB: config.maxTotalMB,
            allowedExtensions: config.allowedExtensions,
            allowedAccept: config.allowedAccept,
            allowedFormatLabel: config.allowedFormatLabel,
            uploadMessages: UPLOAD_MESSAGES,
            rowsData,
            firstStage,
            documentTypes: documentResult.rows
        });

    } catch (err) {
        console.error("GET /upload error:", err);

        return res.status(500).send(
            "Gagal mengambil konfigurasi upload."
        );
    }
});


router.post("/upload", checkAuth, upload.array("documents"), async (req, res) => {
    const folderName = `integration-${randomUUID()}`;
    const folderPath = path.join(STORAGE_ROOT, folderName);

    let client;
    let folderCreated = false;
    let transactionStarted = false;

    try {
      const files = req.files || [];

      await validateUploadBatch(
          files,
          req.uploadConfig
      );

      const institution = text(req.body.institutionName, 256);
      const apiName = text(req.body.integrationType, 150);

      const documentTypeIds = ensureArray(
          req.body.documentTypeIds
      ).map(value => Number(value));

      if (!institution || !apiName) {
        throw new Error("Nama mitra (Partner Name) dan API Name wajib diisi.");
      }

      if (documentTypeIds.length !== files.length) {
          throw new Error(
              "Jumlah jenis dokumen tidak sesuai dengan jumlah file."
          );
      }

      for (const id of documentTypeIds) {
          if (!Number.isSafeInteger(id) || id <= 0) {
              throw new Error("Jenis dokumen tidak valid.");
          }
      }

      await fs.mkdir(folderPath, {
        recursive: true,
      });

      folderCreated = true;

      client = await db.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      const apiNameResult = await client.query(
          `SELECT id
           FROM api_name
           WHERE api_name = $1
           LIMIT 1`,
          [apiName]
      );

      if (apiNameResult.rows.length === 0) {
          throw new Error(
              "API Name tidak terdaftar. Silakan pilih API Name yang tersedia."
          );
      }

      const timestamp = getWIBTimestamp();

      const integrationResult = await client.query(
          `INSERT INTO upload_document
              (name, api_name, folder_name, user_id, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $5)
          RETURNING id`,
          [
              institution,
              apiName,
              folderName,
              req.session.userId,
              timestamp
          ]
      );
      
      const integrationId = integrationResult.rows[0].id;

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
          JOIN workflow_stages ws
              ON ws.id = iws.workflow_stage_id
             AND ws.is_active = TRUE
          JOIN workflow_document_types wdt
              ON wdt.stage_id = ws.id
          WHERE iws.upload_document_id = $1
            AND wdt.is_active = TRUE
          `,
          [integrationId]
      );

      const firstStageDocumentsResult = await client.query(
          `
          SELECT
              iwd.id AS workflow_document_id,
              iwd.workflow_document_type_id,
              iwd.document_name_snapshot
          FROM integration_workflow_documents iwd
          JOIN integration_workflow_stages iws
              ON iws.id = iwd.integration_workflow_stage_id
          WHERE iws.upload_document_id = $1
            AND iws.stage_order_snapshot = (
                SELECT MIN(iws2.stage_order_snapshot)
                FROM integration_workflow_stages iws2
                WHERE iws2.upload_document_id = $1
                  AND EXISTS (
                      SELECT 1
                      FROM integration_workflow_documents iwd2
                      INNER JOIN workflow_document_types wdt2
                          ON wdt2.id = iwd2.workflow_document_type_id
                         AND wdt2.is_active = TRUE
                      WHERE iwd2.integration_workflow_stage_id = iws2.id
                  )
            )
          `,
          [integrationId]
      );

      const workflowDocumentMap = new Map();

      for (const item of firstStageDocumentsResult.rows) {
          workflowDocumentMap.set(
              Number(item.workflow_document_type_id),
              {
                  id: item.workflow_document_id,
                  name: item.document_name_snapshot
              }
          );
      }

      for (const documentTypeId of documentTypeIds) {
          if (!workflowDocumentMap.has(documentTypeId)) {
              throw new Error(
                  "Jenis dokumen tidak valid atau bukan bagian dari stage pertama."
              );
          }
      }
      
      for (let i = 0; i < files.length; i++) {
          const metadata = await writeUploadedFile(
              files[i],
              folderPath
          );

          const selectedDocument = workflowDocumentMap.get(
              documentTypeIds[i]
          );

          await insertDocument(
              client,
              integrationId,
              metadata,
              selectedDocument.name,
              selectedDocument.id
          );
      }

      await client.query("COMMIT");
      transactionStarted = false;

      const successMessage = `Data integrasi dengan ${institution}, sebanyak ${files.length} dokumen berhasil diunggah.`;

      req.flash("success", successMessage);

      if (req.get("X-Requested-With") === "XMLHttpRequest") {
        return req.session.save(function (err) {
          if (err) {
            console.error("Gagal menyimpan session:", err);

            return res.status(500).json({
              success: false,
              message:
                "Data berhasil disimpan, tetapi notifikasi gagal disimpan.",
            });
          }

          return res.status(200).json({
            success: true,
            redirectUrl: "/",
          });
        });
      }

      return res.redirect("/");
    } catch (err) {
      if (client && transactionStarted) {
          await client.query("ROLLBACK").catch((rollbackError) => {
              console.error("Gagal melakukan rollback:", rollbackError);
          });

          transactionStarted = false;
      }

      if (folderCreated) {
        await fs
          .rm(folderPath, {
            recursive: true,
            force: true,
          })
          .catch((cleanupError) => {
            console.error("Gagal membersihkan folder upload:", cleanupError);
          });
      }

      const errorMessage = err.message || "Gagal menyimpan dokumen.";

      if (req.get("X-Requested-With") === "XMLHttpRequest") {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      return flashError(req, res, errorMessage, "/upload");
    } finally {
        await cleanupTemporaryFiles(req.files || []);

        if (client) {
            client.release();
        }
    }
  },
);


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

    // Batas upload hanya dipakai untuk petunjuk dan pemeriksaan awal di
    // dropzone. Validasi sebenarnya tetap dilakukan server saat upload,
    // sehingga kegagalan membaca konfigurasi tidak boleh menggagalkan halaman.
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

    // Multer sudah menulis file ke folder sementara sebelum token diperiksa.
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

      // Jika jenis dokumen master dipilih, pakai baris workflow yang sudah
      // ada. Nama tampilan kustom hanya disimpan pada baris file, supaya
      // tidak terbentuk baris workflow ganda untuk jenis yang sama.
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

router.get("/view_file", checkAuth, async (req, res) => {
  try {
    const docId = Number(req.query.documentId);
    if (!Number.isInteger(docId) || docId <= 0) return res.status(400).send("ID dokumen tidak valid.");

    const result = await db.query(
      `SELECT d.*, i.folder_name
      FROM uploaded_documents d
      JOIN upload_document i
          ON i.id = d.upload_document_id
      WHERE d.id = $1
        AND ($2 = 'admin' OR i.user_id = $3)`,
      [docId, req.session.role, req.session.userId]
    );

    const doc = result.rows[0];
    if (!doc) return res.status(404).send("Dokumen tidak ditemukan.");

    const absolutePath = path.resolve(STORAGE_ROOT, doc.folder_name, doc.stored_filename);
    const relative = path.relative(STORAGE_ROOT, absolutePath);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
      return res.status(403).send("Akses file ditolak.");
    }

    await fs.access(absolutePath);
    const ext = path.extname(doc.original_filename).toLowerCase();
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", doc.mime_type || "application/octet-stream");
    const disposition = ext === ".pdf" ? "inline" : "attachment";
    res.setHeader("Content-Disposition", `${disposition}; filename*=UTF-8''${encodeURIComponent(doc.original_filename)}`);
    return res.sendFile(absolutePath);
  } catch (err) {
    if (err.code === "ENOENT") return res.status(404).send("File fisik tidak ditemukan.");
    console.error("POST /view_file error:", err);
    res.status(500).send("Gagal membuka dokumen.");
  }
});


router.get("/download_zip", checkAuth, async (req, res) => {
  let archive;

  try {
    const id = Number(req.query.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).send("ID integrasi tidak valid.");
    }

    const integration = await getIntegration(id, req);

    if (!integration) {
      return res.status(404).send("Data integrasi tidak ditemukan.");
    }

    const result = await db.query(
      `SELECT
          d.id,
          d.original_filename,
          d.stored_filename,
          i.folder_name
       FROM uploaded_documents d
       INNER JOIN upload_document i
          ON i.id = d.upload_document_id
       WHERE d.upload_document_id = $1
       ORDER BY d.id ASC`,
      [id]
    );

    const documents = result.rows;

    if (documents.length === 0) {
      return res.status(404).send("Belum ada dokumen untuk diunduh.");
    }

    const folderPath = path.resolve(
      STORAGE_ROOT,
      integration.folder_name
    );

    const relativeFolder = path.relative(
      STORAGE_ROOT,
      folderPath
    );

    if (
      !relativeFolder ||
      relativeFolder.startsWith("..") ||
      path.isAbsolute(relativeFolder)
    ) {
      return res.status(403).send("Akses folder ditolak.");
    }

    const files = [];

    for (const doc of documents) {
      const storedFilename = doc.stored_filename;

      if (
        !storedFilename ||
        path.basename(storedFilename) !== storedFilename
      ) {
        return res.status(403).send("Nama file tidak valid.");
      }

      const filePath = path.resolve(
        folderPath,
        storedFilename
      );

      const relativeFile = path.relative(
        folderPath,
        filePath
      );

      if (
        !relativeFile ||
        relativeFile.startsWith("..") ||
        path.isAbsolute(relativeFile)
      ) {
        return res.status(403).send("Akses file ditolak.");
      }

      try {
        await fs.access(filePath);
      } catch {
        return res.status(404).send(
          `File tidak ditemukan: ${safeOriginalName(doc.original_filename)}`
        );
      }

      files.push({
        filePath,
        originalFilename: safeOriginalName(
          doc.original_filename
        )
      });
    }

    const safePartnerName = text(integration.name, 100)
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "_");

    const safeApiName = text(integration.api_name, 100)
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "_");

    const zipFilename =
      `${safePartnerName}_${safeApiName}_Documents.zip`;

    const usedNames = new Set();

    function getUniqueFilename(filename) {
      const extension = path.extname(filename);
      const basename = path.basename(filename, extension);

      let uniqueName = filename;
      let counter = 2;

      while (usedNames.has(uniqueName.toLowerCase())) {
        uniqueName = `${basename} (${counter})${extension}`;
        counter++;
      }

      usedNames.add(uniqueName.toLowerCase());

      return uniqueName;
    }

    res.setHeader(
      "Content-Type",
      "application/zip"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="documents.zip"; filename*=UTF-8''${encodeURIComponent(zipFilename)}`
    );

    res.setHeader(
      "X-Content-Type-Options",
      "nosniff"
    );

    archive = new archiver.ZipArchive({
      zlib: {
        level: 6
      }
    });

    archive.on("warning", (err) => {
      console.error("ZIP archive warning:", err);

      archive.abort();

      if (!res.headersSent) {
        res.status(500).send("Terjadi kesalahan saat membuat ZIP.");
      } else {
        res.destroy(err);
      }
    });

    archive.on("error", (err) => {
      console.error("ZIP archive error:", err);

      if (!res.headersSent) {
        res.status(500).send("Gagal membuat file ZIP.");
      } else {
        res.destroy(err);
      }
    });

    archive.pipe(res);

    for (const file of files) {
      const archiveFilename = getUniqueFilename(
        file.originalFilename
      );

      archive.file(file.filePath, {
        name: archiveFilename
      });
    }

    await archive.finalize();

  } catch (err) {
    console.error("GET /download_zip error:", err);

    if (archive) {
      archive.abort();
    }

    if (!res.headersSent) {
      return res.status(500).send(
        "Gagal mengunduh dokumen dalam format ZIP."
      );
    }

    res.destroy(err);
  }
});


router.get("/update_data", checkAuth, async (req, res) => {
  try {
    const id = Number(req.query.id);
    const uploadConfig = await getUploadConfig();

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).send("ID integrasi tidak valid.");
    }

    const integration = await getIntegration(id, req);

    if (!integration) {
        return res.status(404).send(
            "Data integrasi tidak ditemukan."
        );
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

    const result = await db.query(
      `SELECT
        id,
        document_name,
        original_filename,
        mime_type,
        file_size,
        created_at
       FROM uploaded_documents
       WHERE upload_document_id = $1
       ORDER BY id ASC`,
      [id]
    );

    const documents = result.rows;

    const dataDb = (await db.query("SELECT api_name FROM api_name ORDER BY id ASC;")).rows;

    let rowsData = "";

    if (dataDb.length === 0) {
        rowsData = `<option value="" disabled selected>No API names available</option>`;
    } else {
        for (let i = 0; i < dataDb.length; i++) {
            const currentApiName = dataDb[i].api_name;
            const isSelected = integration.api_name === currentApiName ? 'selected' : '';

            rowsData += `<option value="${escapeHTML(currentApiName)}" ${isSelected}>${escapeHTML(currentApiName)}</option>`;
        }
    }

    let documentsHTML = "";

    if (documents.length === 0 && !workflowProgress) {

        documentsHTML = `
            <div class="text-center text-muted py-5">
                <i class="fas fa-folder-open mb-3"
                style="font-size: 30px;"></i>

                <p class="mb-0">
                    No documents have been uploaded yet.
                </p>
            </div>
        `;

    } else {
        const assignedFileIds = new Set();

        let documentNumber = 0;

        if (workflowProgress) {
            for (const stage of workflowProgress.stages) {

                // Reset document numbering for each workflow stage.
                documentNumber = 0;

                let stageHTML = "";
                let stageFileCount = 0;

                for (const workflowDocument of stage.documents) {

                    const files = workflowDocument.files || [];

                    let documentHTML = "";

                    if (files.length === 0) {
                        documentHTML = `
                            <div class="workflow-current-document-empty">
                                <i class="far fa-file"></i>
                                <span>No file uploaded yet</span>
                            </div>
                        `;
                    }

                    for (const file of files) {

                        assignedFileIds.add(String(file.id));

                        documentNumber++;

                        const fileSize = (
                            Number(file.file_size) /
                            (1024 * 1024)
                        ).toFixed(2);

                        documentHTML += `
                            <div class="doc-row main-doc-item workflow-current-file">

                                <div class="workflow-current-file-content">

                                    <div class="workflow-current-file-number">
                                        ${documentNumber}.
                                    </div>

                                    <div class="workflow-current-file-information">

                                        <div class="workflow-current-file-heading">

                                            <div class="flex-fill">

                                                <div class="document-name">
                                                    ${escapeHTML(workflowDocument.name)}
                                                </div>

                                                <div class="workflow-current-file-name">
                                                    ${escapeHTML(file.original_filename)}
                                                    · ${fileSize} MB
                                                </div>

                                            </div>

                                            <label class="workflow-delete-label">

                                                <input
                                                    type="checkbox"
                                                    name="deleteDocumentIds"
                                                    value="${encodeURIComponent(file.id)}"
                                                    class="delete-doc"
                                                >

                                                Delete

                                            </label>

                                        </div>


                                        <div class="workflow-current-file-actions">

                                            <a
                                                href="/view_file?documentId=${encodeURIComponent(file.id)}"
                                                target="_blank"
                                                class="workflow-current-view"
                                            >
                                                <i class="fas fa-eye mr-1"></i>
                                                View
                                            </a>

                                        </div>


                                        <div class="workflow-replacement">

                                            <label>
                                                Replace Document
                                                <span>(Optional)</span>
                                            </label>

                                            <div class="custom-file">

                                                <input
                                                    type="file"
                                                    class="custom-file-input replacement-file"
                                                    id="replace_${file.id}"
                                                    name="replacementFiles"
                                                    data-id="${file.id}"
                                                    accept="${uploadConfig.allowedAccept}"
                                                >

                                                <label
                                                    class="custom-file-label"
                                                    for="replace_${file.id}"
                                                >
                                                    Choose replacement file...
                                                </label>

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            </div>
                        `;
                    }

                    stageFileCount += files.length;

                    stageHTML += `
                        <div class="workflow-current-document-group">

                            <div class="workflow-current-document-heading">

                                <div>
                                    <strong>
                                        ${escapeHTML(workflowDocument.name)}
                                    </strong>

                                    <small>
                                        ${workflowDocument.isRequired
                                            ? "Required Document"
                                            : "Optional Document"}
                                    </small>
                                </div>

                                <span>
                                    ${files.length} file
                                </span>

                            </div>

                            <div class="workflow-current-document-files">
                                ${documentHTML}
                            </div>

                        </div>
                    `;
                }

                if (stage.documents.length === 0) {
                    stageHTML = `
                        <div class="text-center text-muted py-4">
                            <i class="fas fa-folder-open mb-2"></i>
                            <p class="mb-0">
                                No document types are configured for this stage.
                            </p>
                        </div>
                    `;
                }

                const lastStage = workflowProgress.stages[
                    workflowProgress.stages.length - 1
                ];

                const shouldOpenStage =
                    stage.status === "IN_PROGRESS" ||
                    (
                        workflowProgress.isCompleted &&
                        String(stage.id) === String(lastStage.id)
                    );

                let stageStatusLabel = "Not Started";
                let stageStatusClass = "is-pending";

                if (stage.status === "COMPLETED") {
                    stageStatusLabel = "Completed";
                    stageStatusClass = "is-completed";
                } else if (stage.status === "IN_PROGRESS") {
                    stageStatusLabel = "In Progress";
                    stageStatusClass = "is-active";
                }

                documentsHTML += `
                    <details
                        class="ud-stage-accordion ${stageStatusClass}"
                        ${shouldOpenStage ? "open" : ""}
                    >

                        <summary class="ud-stage-summary">

                            <div class="ud-stage-number">
                                ${
                                    stage.status === "COMPLETED"
                                        ? "✓"
                                        : String(stage.order).padStart(2, "0")
                                }
                            </div>

                            <div class="ud-stage-information">

                                <strong>
                                    ${escapeHTML(stage.name)}
                                </strong>

                                <small>
                                    ${stageFileCount} files saved
                                    · ${stage.uploadedDocuments} of ${stage.totalDocuments} document types complete
                                </small>

                            </div>

                            <div class="ud-stage-meta">

                                <span class="ud-stage-status ${stageStatusClass}">
                                    ${stageStatusLabel}
                                </span>

                            </div>

                            <span class="ud-stage-chevron"></span>

                        </summary>

                        <div class="ud-stage-content">

                            ${stageHTML}

                        </div>

                    </details>
                `;
            }
        }

        const unassignedDocuments = workflowProgress
            ? documents.filter(
                doc => !assignedFileIds.has(String(doc.id))
            )
            : documents;

        if (unassignedDocuments.length > 0) {

            let legacyHTML = "";

            for (const doc of unassignedDocuments) {

                documentNumber++;

                const fileSize = (
                    Number(doc.file_size) /
                    (1024 * 1024)
                ).toFixed(2);

                legacyHTML += `
                    <div class="doc-row main-doc-item workflow-current-file">

                        <div class="workflow-current-file-content">

                            <div class="workflow-current-file-number">
                                ${documentNumber}.
                            </div>

                            <div class="workflow-current-file-information">

                                <div class="workflow-current-file-heading">

                                    <div class="flex-fill">

                                        <div class="document-name">
                                            ${escapeHTML(doc.document_name)}
                                        </div>

                                        <div class="workflow-current-file-name">
                                            ${escapeHTML(doc.original_filename)}
                                            · ${fileSize} MB
                                        </div>

                                    </div>

                                    <label class="workflow-delete-label">

                                        <input
                                            type="checkbox"
                                            name="deleteDocumentIds"
                                            value="${encodeURIComponent(doc.id)}"
                                            class="delete-doc"
                                        >

                                        Delete

                                    </label>

                                </div>

                                <div class="workflow-current-file-actions">

                                    <a
                                        href="/view_file?documentId=${encodeURIComponent(doc.id)}"
                                        target="_blank"
                                        class="workflow-current-view"
                                    >
                                        <i class="fas fa-eye mr-1"></i>
                                        View Document
                                    </a>

                                </div>

                                <div class="workflow-replacement">

                                    <label>
                                        Replace Document
                                        <span>(Optional)</span>
                                    </label>

                                    <div class="custom-file">

                                        <input
                                            type="file"
                                            class="custom-file-input replacement-file"
                                            id="replace_${doc.id}"
                                            name="replacementFiles"
                                            data-id="${doc.id}"
                                            accept="${uploadConfig.allowedAccept}"
                                        >

                                        <label
                                            class="custom-file-label"
                                            for="replace_${doc.id}"
                                        >
                                            Choose replacement file...
                                        </label>

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>
                `;
            }

            documentsHTML += `
                <details class="ud-stage-accordion ud-legacy-accordion" open>

                    <summary class="ud-stage-summary">

                        <div class="ud-stage-number">
                            <i class="fas fa-folder"></i>
                        </div>

                        <div class="ud-stage-information">

                            <strong>
                                ${workflowProgress
                                    ? "Other Documents" : "Document List"}
                            </strong>

                            <small>
                                ${workflowProgress
                                    ? `${unassignedDocuments.length} ${unassignedDocuments.length === 1 ? 'document' : 'documents'} not yet linked to the workflow`
                                    : `${unassignedDocuments.length} ${unassignedDocuments.length === 1 ? 'document' : 'documents'} saved`}
                            </small>


                        </div>

                        <div class="ud-stage-meta">
                            <span class="ud-stage-status is-pending">
                                Other documents
                            </span>
                        </div>

                        <span class="ud-stage-chevron"></span>

                    </summary>

                    <div class="ud-stage-content">

                        ${legacyHTML}

                    </div>

                </details>
            `;
        }

    }

    const successMessage = req.flash("success")[0] || "";
    const errorMessage = req.flash("error")[0] || "";

    return res.render("update_data.ejs", {
        integration,

        workflowProgress,
        activeStage,
        workflowDocumentTypes,

        documentsHTML,
        rowsData,
        totalDocuments: documents.length,

        maxMB: uploadConfig.maxMB,
        maxFiles: uploadConfig.maxFiles,
        maxTotalMB: uploadConfig.maxTotalMB,

        allowedExtensions: uploadConfig.allowedExtensions,
        allowedAccept: uploadConfig.allowedAccept,
        allowedFormatLabel: uploadConfig.allowedFormatLabel,

        uploadMessages: UPLOAD_MESSAGES,

        successMessage,
        errorMessage
    });
  } catch (err) {
    console.error("GET /update_data error:", err);
    return res.status(500).send("Gagal membuka halaman edit.");
  }
});


router.post("/update_data",checkAuth,upload.fields([
        { name: "newDocuments" },
        { name: "replacementFiles" }
    ]),
    async (req, res) => {
        const id = Number(req.query.id);
        const redirectUrl = `/update_data?id=${encodeURIComponent(id)}`;

        let client;
        let folderPath;

        let transactionStarted = false;

        const filesWritten = [];
        const filesToDelete = [];

        let deletedCount = 0;

        try {
                        if (!Number.isSafeInteger(id) || id <= 0) {
                return res.status(400).send(
                    "ID integrasi tidak valid."
                );
            }

            const integration = await getIntegration(id, req);

            if (!integration) {
                return res.status(404).send(
                    "Data integrasi tidak ditemukan."
                );
            }

            const newFiles = req.files?.newDocuments || [];
            const replacementFiles = req.files?.replacementFiles || [];

            const deleteIds = ensureArray(
                req.body.deleteDocumentIds
            ).map(value => Number(value));

            if (
                deleteIds.some(id =>
                    !Number.isSafeInteger(id) || id <= 0
                )
            ) {
                throw new Error("ID dokumen yang akan dihapus tidak valid.");
            }

            const replacementIds = ensureArray(
                req.body.replacementDocumentIds
            ).map(value => Number(value));

            if (
                replacementIds.length !== replacementFiles.length ||
                replacementIds.some(value =>
                    !Number.isSafeInteger(value) || value <= 0
                ) ||
                new Set(replacementIds).size !== replacementIds.length
            ) {
                throw new Error(
                    "Data dokumen pengganti tidak valid."
                );
            }

            if (replacementIds.some(value => deleteIds.includes(value))) {
                throw new Error(
                    "Dokumen yang sama tidak bisa dihapus dan diganti sekaligus."
                );
            }

            const totalFiles = [
                ...newFiles,
                ...replacementFiles
            ];

            const config = req.uploadConfig;

            for (const file of totalFiles) {
                const extension = path.extname(
                    file.originalname || ""
                ).toLowerCase();

                if (!config.allowedExtensions.includes(extension)) {
                    throw new Error(
                        getUploadMessage("unsupportedExtension", {
                            formats: config.allowedFormatLabel
                        })
                    );
                }
            }

            if (totalFiles.length > config.maxFiles) {
                throw new Error(
                    getUploadMessage("maxFilesExceeded", {
                        maxFiles: config.maxFiles
                    })
                );
            }

            const totalFileSize = totalFiles.reduce(
                (sum, file) => sum + file.size,
                0
            );

            if (totalFileSize > config.maxTotalSize) {
                throw new Error(
                    getUploadMessage("totalSizeExceeded", {
                        maxTotalMB: config.maxTotalMB
                    })
                );
            }

            for (const file of totalFiles) {
                if (file.size > config.maxFileSize) {
                    throw new Error(
                        getUploadMessage("fileTooLarge", {
                            maxMB: config.maxMB
                        })
                    );
                }
            }

            await validateFileSignatures(totalFiles);

            const institution = text(
                req.body.institutionName,
                256
            );

            const apiName = text(
                req.body.integrationType,
                150
            );

            if (!institution || !apiName) {
                throw new Error(
                    "Nama mitra dan API Name wajib diisi."
                );
            }

            const apiNameResult = await db.query(
                `SELECT id
                 FROM api_name
                 WHERE api_name = $1
                 LIMIT 1`,
                [apiName]
            );

            if (apiNameResult.rows.length === 0) {
                throw new Error(
                    "API Name tidak terdaftar. Silakan pilih API Name yang tersedia."
                );
            }

            let workflowProgress = null;
            let activeStage = null;
            let activeDocumentMap = new Map();

            if (newFiles.length > 0) {
                workflowProgress =
                    await getIntegrationWorkflowProgress(id);

                if (workflowProgress) {
                    activeStage = workflowProgress.activeStage;

                    if (!activeStage) {
                        throw new Error(
                            "Seluruh tahapan workflow telah selesai. Tidak ada tahapan aktif untuk menerima dokumen baru."
                        );
                    }

                    activeDocumentMap = new Map(
                        activeStage.documents.map(document => [
                            String(document.id),
                            document
                        ])
                    );
                }
            }

            const newWorkflowDocumentIds = ensureArray(
                req.body.newWorkflowDocumentIds
            ).map(value => String(value).trim());

            const newLegacyDocumentNames = ensureArray(
                req.body.newLegacyDocumentNames
            ).map(value => text(value, 255));

            const selectedDocuments = [];

            if (newFiles.length > 0) {

                if (workflowProgress) {

                    if (
                        newWorkflowDocumentIds.length !== newFiles.length ||
                        newLegacyDocumentNames.length > 0
                    ) {
                        throw new Error(
                            "Jumlah atau jenis dokumen workflow tidak sesuai dengan file yang diunggah."
                        );
                    }

                    for (const documentId of newWorkflowDocumentIds) {
                        if (!/^[1-9]\d*$/.test(documentId)) {
                            throw new Error(
                                "ID jenis dokumen tidak valid."
                            );
                        }

                        const selectedDocument =
                            activeDocumentMap.get(documentId);

                        if (!selectedDocument) {
                            throw new Error(
                                "Jenis dokumen tidak valid atau bukan bagian dari tahapan workflow aktif."
                            );
                        }

                        selectedDocuments.push({
                            name: selectedDocument.name,
                            id: selectedDocument.id
                        });
                    }

                } else {

                    if (
                        newLegacyDocumentNames.length !== newFiles.length ||
                        newWorkflowDocumentIds.length > 0
                    ) {
                        throw new Error(
                            "Jumlah nama dokumen tidak sesuai dengan jumlah file."
                        );
                    }

                    for (const documentName of newLegacyDocumentNames) {
                        if (!documentName) {
                            throw new Error(
                                "Nama dokumen wajib diisi."
                            );
                        }

                        selectedDocuments.push({
                            name: documentName,
                            id: null
                        });
                    }
                }
            }

            const hasMetadataChanges =
                institution !== integration.name ||
                apiName !== integration.api_name;

            const hasDocumentChanges =
                deleteIds.length > 0 ||
                replacementFiles.length > 0 ||
                newFiles.length > 0;

            if (!hasMetadataChanges && !hasDocumentChanges) {
                throw new Error(
                    "Tidak ada perubahan yang perlu disimpan."
                );
            }

            folderPath = path.resolve(
                STORAGE_ROOT,
                integration.folder_name
            );

            const relativeFolder = path.relative(
                STORAGE_ROOT,
                folderPath
            );

            if (
                !relativeFolder ||
                relativeFolder.startsWith("..") ||
                path.isAbsolute(relativeFolder)
            ) {
                throw new Error(
                    "Lokasi penyimpanan dokumen tidak valid."
                );
            }

            await fs.mkdir(folderPath, {
                recursive: true
            });

            client = await db.connect();

            await client.query("BEGIN");

            transactionStarted = true;

            await client.query(
                `
                UPDATE upload_document
                SET
                    name = $1,
                    api_name = $2,
                    updated_at = $3
                WHERE id = $4
                `,
                [
                    institution,
                    apiName,
                    getWIBTimestamp(),
                    id
                ]
            );

            if (deleteIds.length > 0) {
                const deleted = await client.query(
                    `
                    DELETE FROM uploaded_documents
                    WHERE upload_document_id = $1
                      AND id = ANY($2::int[])
                    RETURNING stored_filename, workflow_document_id
                    `,
                    [
                        id,
                        deleteIds
                    ]
                );

                if (deleted.rows.length !== deleteIds.length) {
                    throw new Error(
                        "Sebagian dokumen yang akan dihapus tidak ditemukan."
                    );
                }

                deletedCount = deleted.rows.length;

                filesToDelete.push(
                    ...deleted.rows.map(
                        row => row.stored_filename
                    )
                );

                const customWorkflowDocumentIds = [
                    ...new Set(
                        deleted.rows
                            .map(row => row.workflow_document_id)
                            .filter(Boolean)
                            .map(String)
                    )
                ];

                if (customWorkflowDocumentIds.length > 0) {
                    await client.query(
                        `
                        DELETE FROM integration_workflow_documents
                        WHERE id = ANY($1::bigint[])
                          AND workflow_document_type_id IS NULL
                          AND NOT EXISTS (
                              SELECT 1
                              FROM uploaded_documents ud
                              WHERE ud.workflow_document_id = integration_workflow_documents.id
                          )
                        `,
                        [customWorkflowDocumentIds]
                    );
                }
            }

            for (let i = 0; i < replacementFiles.length; i++) {
                const docId = replacementIds[i];

                const old = await client.query(
                    `
                    SELECT stored_filename
                    FROM uploaded_documents
                    WHERE id = $1
                      AND upload_document_id = $2
                    FOR UPDATE
                    `,
                    [
                        docId,
                        id
                    ]
                );

                if (!old.rows[0]) {
                    throw new Error(
                        "Dokumen yang akan diganti tidak ditemukan."
                    );
                }

                const metadata = await writeUploadedFile(
                    replacementFiles[i],
                    folderPath
                );

                filesWritten.push(metadata.stored_filename);

                await client.query(
                    `
                    UPDATE uploaded_documents
                    SET
                        original_filename = $1,
                        stored_filename = $2,
                        mime_type = $3,
                        file_size = $4,
                        created_at = $5
                    WHERE id = $6
                      AND upload_document_id = $7
                    `,
                    [
                        metadata.original_filename,
                        metadata.stored_filename,
                        metadata.mime_type,
                        metadata.file_size,
                        getWIBTimestamp(),
                        docId,
                        id
                    ]
                );

                filesToDelete.push(
                    old.rows[0].stored_filename
                );
            }

            for (let i = 0; i < newFiles.length; i++) {
                const metadata = await writeUploadedFile(
                    newFiles[i],
                    folderPath
                );

                filesWritten.push(metadata.stored_filename);

                const selectedDocument =
                    selectedDocuments[i];

                await insertDocument(
                    client,
                    id,
                    metadata,
                    selectedDocument.name,
                    selectedDocument.id
                );
            }

            await client.query("COMMIT");

            transactionStarted = false;

            for (const filename of filesToDelete) {
                if (
                    !filename ||
                    path.basename(filename) !== filename
                ) {
                    console.error(
                        "Nama file lama tidak valid:",
                        filename
                    );

                    continue;
                }

                await fs.unlink(
                    path.join(folderPath, filename)
                ).catch(err => {
                    if (err.code !== "ENOENT") {
                        console.error(
                            "Gagal membersihkan file lama:",
                            err
                        );
                    }
                });
            }

            let successMessage =
                "Perubahan dokumen berhasil disimpan.";

            if (deletedCount > 0 && newFiles.length === 0) {
                successMessage =
                    `${deletedCount} dokumen berhasil dihapus.`;
            } else if (
                deletedCount > 0 &&
                newFiles.length > 0
            ) {
                successMessage =
                    `${deletedCount} dokumen berhasil dihapus dan ${newFiles.length} dokumen baru berhasil diunggah.`;
            } else if (newFiles.length > 0) {
                successMessage =
                    `${newFiles.length} dokumen baru berhasil diunggah.`;
            } else if (replacementFiles.length > 0) {
                successMessage =
                    `${replacementFiles.length} dokumen berhasil diganti.`;
            }

            req.flash("success", successMessage);

            return req.session.save(function (err) {
                if (err) {
                    console.error(
                        "Gagal menyimpan session:",
                        err
                    );

                    return res.status(500).json({
                        success: false,
                        message:
                            "Perubahan berhasil disimpan, tetapi notifikasi gagal disimpan."
                    });
                }

                return res.status(200).json({
                    success: true,
                    redirectUrl: `/read_data?id=${id}`
                });
            });

        } catch (err) {
            console.error(
                "POST /update_data error:",
                err
            );

            let rollbackSucceeded = false;

            if (client && transactionStarted) {
                try {
                    await client.query("ROLLBACK");

                    transactionStarted = false;
                    rollbackSucceeded = true;

                } catch (rollbackError) {
                    console.error(
                        "Gagal melakukan rollback:",
                        rollbackError
                    );
                }
            }

            if (rollbackSucceeded && folderPath) {
                for (const filename of filesWritten) {
                    try {
                        await fs.unlink(
                            path.join(folderPath, filename)
                        );

                    } catch (cleanupError) {
                        if (cleanupError.code !== "ENOENT") {
                            console.error(
                                "Gagal membersihkan file baru:",
                                cleanupError
                            );
                        }
                    }
                }
            }

            const errorMessage =
                err.message ||
                "Gagal memperbarui dokumen.";

            if (
                req.get("X-Requested-With") ===
                "XMLHttpRequest"
            ) {
                return res.status(400).json({
                    success: false,
                    message: errorMessage
                });
            }

            return flashError(
                req,
                res,
                errorMessage,
                redirectUrl
            );

        } finally {
            await cleanupTemporaryFiles([
                ...(req.files?.newDocuments || []),
                ...(req.files?.replacementFiles || [])
            ]);

            client?.release();
        }
    }
);


router.post("/delete_file", checkAuth, async (req, res) => {
    let client;
    let transactionStarted = false;
    let transactionCommitted = false;

    let quarantinedFile = null;

    try {
        const id = Number(req.query.id);
        const docId = Number(req.query.documentId);

        if (
            !Number.isSafeInteger(id) ||
            id <= 0 ||
            !Number.isSafeInteger(docId) ||
            docId <= 0
        ) {
            return res.status(400).send("Parameter tidak valid.");
        }

        client = await db.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const integrationResult = await client.query(
            `
            SELECT id, folder_name
            FROM upload_document
            WHERE id = $1
              AND ($2 = 'admin' OR user_id = $3)
            FOR UPDATE
            `,
            [
                id,
                req.session.role,
                req.session.userId
            ]
        );

        const integration = integrationResult.rows[0];

        if (!integration) {
            throw new Error(
                "Data integrasi tidak ditemukan atau akses ditolak."
            );
        }

        const documentResult = await client.query(
            `
            SELECT id, stored_filename, workflow_document_id
            FROM uploaded_documents
            WHERE id = $1
              AND upload_document_id = $2
            FOR UPDATE
            `,
            [docId, id]
        );

        const document = documentResult.rows[0];

        if (!document) {
            throw new Error("Dokumen tidak ditemukan.");
        }

        const folderName = integration.folder_name;
        const storedFilename = document.stored_filename;

        if (
            typeof folderName !== "string" ||
            !folderName ||
            path.basename(folderName) !== folderName
        ) {
            throw new Error("Nama folder penyimpanan tidak valid.");
        }

        if (
            typeof storedFilename !== "string" ||
            !storedFilename ||
            path.basename(storedFilename) !== storedFilename
        ) {
            throw new Error("Nama file penyimpanan tidak valid.");
        }

        const folderPath = getSafeStoragePath(folderName);
        const originalPath = getSafeStoragePath(
            folderName,
            storedFilename
        );

        const quarantineFilename = `.deleting-${randomUUID()}`;

        const quarantinePath = getSafeStoragePath(
            folderName,
            quarantineFilename
        );

        try {
            await fs.rename(originalPath, quarantinePath);

            quarantinedFile = {
                originalPath,
                quarantinePath
            };

        } catch (error) {
            if (error.code !== "ENOENT") {
                throw error;
            }

            console.warn(
                `File fisik tidak ditemukan saat penghapusan: ${originalPath}`
            );
        }

        await client.query(
            `
            DELETE FROM uploaded_documents
            WHERE id = $1
              AND upload_document_id = $2
            `,
            [docId, id]
        );

        // Dokumen kustom tanpa file tersisa tidak boleh menggantung di
        // workflow, karena akan membuat stage tidak pernah selesai.
        if (document.workflow_document_id) {
            await client.query(
                `
                DELETE FROM integration_workflow_documents
                WHERE id = $1
                  AND workflow_document_type_id IS NULL
                  AND NOT EXISTS (
                      SELECT 1
                      FROM uploaded_documents ud
                      WHERE ud.workflow_document_id = $1
                  )
                `,
                [document.workflow_document_id]
            );
        }

        await client.query(
            `
            UPDATE upload_document
            SET updated_at = $1
            WHERE id = $2
            `,
            [
                getWIBTimestamp(),
                id
            ]
        );

        await client.query("COMMIT");

        transactionStarted = false;
        transactionCommitted = true;

        if (quarantinedFile) {
            await removeStoragePath(
                quarantinedFile.quarantinePath
            );

            quarantinedFile = null;
        }

        req.flash(
            "success",
            "Dokumen dan file fisik berhasil dihapus."
        );

        return res.redirect(`/read_data?id=${id}`);

    } catch (error) {
        console.error("POST /delete_file error:", error);

        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
                transactionStarted = false;
            } catch (rollbackError) {
                console.error(
                    "Gagal rollback delete_file:",
                    rollbackError
                );
            }
        }

        if (!transactionCommitted && quarantinedFile) {
            await restoreQuarantinedPaths([
                quarantinedFile
            ]);
        }

        if (transactionCommitted) {
            req.flash(
                "error",
                "Data dokumen sudah dihapus dari database, tetapi file karantina gagal dibersihkan. Periksa log server dan storage."
            );

            return res.redirect(
                `/read_data?id=${Number(req.query.id)}`
            );
        }

        return res.status(500).send(
            error.message || "Gagal menghapus dokumen."
        );

    } finally {
        client?.release();
    }
});


router.post("/delete", checkAuth, async (req, res) => {
    let client;
    let transactionStarted = false;
    let transactionCommitted = false;

    const quarantinedFolders = [];

    try {
        const idQuery = req.body.id;

        if (
            typeof idQuery !== "string" ||
            !idQuery.trim()
        ) {
            return res.status(400).send("ID tidak valid.");
        }

        const ids = idQuery.split(",").map(value => {
            const id = Number(value.trim());

            if (!Number.isSafeInteger(id) || id <= 0) {
                throw new Error("ID integrasi tidak valid.");
            }

            return id;
        });

        if (new Set(ids).size !== ids.length) {
            return res.status(400).send(
                "Terdapat ID integrasi yang duplikat."
            );
        }

        client = await db.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const result = await client.query(
            `
            SELECT id, folder_name
            FROM upload_document
            WHERE id = ANY($1::int[])
              AND ($2 = 'admin' OR user_id = $3)
            FOR UPDATE
            `,
            [
                ids,
                req.session.role,
                req.session.userId
            ]
        );

        if (result.rows.length !== ids.length) {
            throw new Error(
                "Sebagian data tidak ditemukan atau Anda tidak memiliki akses untuk menghapusnya."
            );
        }

        for (const integration of result.rows) {
            const folderName = integration.folder_name;

            if (
                typeof folderName !== "string" ||
                !folderName ||
                path.basename(folderName) !== folderName
            ) {
                throw new Error(
                    `Nama folder tidak valid untuk integrasi ID ${integration.id}.`
                );
            }

            const originalPath = getSafeStoragePath(folderName);

            const quarantineName =
                `.deleting-${randomUUID()}`;

            const quarantinePath =
                getSafeStoragePath(quarantineName);

            try {
                await fs.rename(
                    originalPath,
                    quarantinePath
                );

                quarantinedFolders.push({
                    originalPath,
                    quarantinePath
                });

            } catch (error) {
                if (error.code !== "ENOENT") {
                    throw error;
                }

                console.warn(
                    `Folder fisik tidak ditemukan: ${originalPath}`
                );
            }
        }

        const deleteResult = await client.query(
            `
            DELETE FROM upload_document
            WHERE id = ANY($1::int[])
            RETURNING id
            `,
            [ids]
        );

        if (deleteResult.rowCount !== ids.length) {
            throw new Error(
                "Jumlah data integrasi yang terhapus tidak sesuai."
            );
        }

        await client.query("COMMIT");

        transactionStarted = false;
        transactionCommitted = true;

        const cleanupErrors = [];

        for (const folder of quarantinedFolders) {
            try {
                await removeStoragePath(
                    folder.quarantinePath,
                    true
                );

            } catch (cleanupError) {
                cleanupErrors.push({
                    path: folder.quarantinePath,
                    error: cleanupError
                });

                console.error(
                    "GAGAL MENGHAPUS FOLDER KARANTINA:",
                    folder.quarantinePath,
                    cleanupError
                );
            }
        }

        const successMessage = ids.length > 1
            ? `${ids.length} data integrasi berhasil dihapus.`
            : "Data integrasi berhasil dihapus.";

        req.flash("success", successMessage);

        if (cleanupErrors.length > 0) {
            req.flash(
                "error",
                `${cleanupErrors.length} folder karantina gagal dibersihkan. Data database sudah terhapus. Periksa log server dan storage.`
            );
        }

        return res.redirect("/");

    } catch (error) {
        console.error("POST /delete error:", error);

        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
                transactionStarted = false;

            } catch (rollbackError) {
                console.error(
                    "Gagal rollback penghapusan integrasi:",
                    rollbackError
                );
            }
        }

        if (!transactionCommitted) {
            await restoreQuarantinedPaths(
                quarantinedFolders
            );
        }

        if (transactionCommitted) {
            req.flash(
                "error",
                "Data database sudah terhapus, tetapi sebagian folder fisik gagal dibersihkan. Periksa log server dan folder storage."
            );

            return res.redirect("/");
        }

        return res.status(500).send(
            error.message ||
            "Terjadi kesalahan saat menghapus data integrasi."
        );

    } finally {
        client?.release();
    }
});

export default router;
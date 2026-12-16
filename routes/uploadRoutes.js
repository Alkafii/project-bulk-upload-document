import express from "express";
import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";

import upload from "../middleware/upload.js";
import { getWIBTimestamp } from "../utils/dateTime.js";

import {
    STORAGE_ROOT,
    checkAuth,
    text,
    ensureArray,
    cleanupTemporaryFiles,
    validateUploadBatch,
    writeUploadedFile,
    insertDocument,
    escapeHTML,
    flashError,
    getUploadConfig,
    UPLOAD_MESSAGES
} from "./shared.js";

const router = express.Router();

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

export default router;

import express from "express";
import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";
import * as archiver from "archiver";
import { randomUUID } from "node:crypto";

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

        // Ambil stage pertama yang aktif
        const stageResult = await db.query(
            `
            SELECT id, name, stage_order
            FROM workflow_stages
            WHERE is_active = TRUE
            ORDER BY stage_order ASC
            LIMIT 1
            `
        );

        if (stageResult.rows.length === 0) {
            throw new Error("Belum ada tahapan workflow yang aktif.");
        }

        const firstStage = stageResult.rows[0];

        // Ambil document type aktif dari stage pertama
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
      const apiName = text(req.body.integrationType, 128);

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

      // 3. Ambil document type dari snapshot stage pertama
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
                SELECT MIN(stage_order_snapshot)
                FROM integration_workflow_stages
                WHERE upload_document_id = $1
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

      // 4. Pastikan semua pilihan user berasal dari stage pertama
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

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).send("ID integrasi tidak valid.");
    }

    const integration = await getIntegration(id, req);

    if (!integration) {
      return res.status(404).send("Data integrasi tidak ditemukan.");
    }

    const workflowProgress =
      await getIntegrationWorkflowProgress(id);

    const itemsPerPage = 10;
    let currentPage = Number(req.query.page);

    if (!Number.isInteger(currentPage) || currentPage < 1) {
      currentPage = 1;
    }

    const summaryResult = await db.query( `SELECT COUNT(*)::int AS total_documents, COALESCE(SUM(file_size), 0)::bigint AS total_file_size FROM uploaded_documents WHERE upload_document_id = $1`, [id] );

    const totalDocuments = Number(summaryResult.rows[0].total_documents);
    const totalSize = (
      Number(summaryResult.rows[0].total_file_size) /
      (1024 * 1024)
    ).toFixed(2);

    let totalPages = Math.ceil(totalDocuments / itemsPerPage);

    if (totalPages < 1) {
      totalPages = 1;
    }

    if (currentPage > totalPages) {
      currentPage = totalPages;
    }

    const offset = (currentPage - 1) * itemsPerPage;

    const docs = await db.query( `SELECT id, document_name, original_filename, mime_type, file_size, created_at FROM uploaded_documents WHERE upload_document_id = $1 ORDER BY id ASC LIMIT $2 OFFSET $3`, [id, itemsPerPage, offset] );

    let documentsHTML = "";

    if (docs.rows.length === 0) {
      documentsHTML = `
        <div class="text-muted text-center py-4">
          Belum ada dokumen.
        </div>
      `;
    } else {
      for (let i = 0; i < docs.rows.length; i++) {
        const doc = docs.rows[i];

        const documentNumber = offset + i + 1;
        const fileSize = (
          Number(doc.file_size) /
          (1024 * 1024)
        ).toFixed(2);

        let rowClass = "";

        if (i !== docs.rows.length - 1) {
            rowClass = "border-bottom pb-3 mb-3";
        }

        documentsHTML += `<div class="main-doc-item d-flex flex-wrap justify-content-between align-items-start ${rowClass}">
                            <div class="d-flex pr-3">
                              <div class="font-weight-bold text-muted mr-3" style="min-width: 25px;" >
                                ${documentNumber}.
                              </div>
                              <div>
                                <div class="font-weight-bold">
                                  ${escapeHTML(doc.document_name)}
                                </div>
                                <small class="text-muted">
                                  ${escapeHTML(doc.original_filename)}
                                  ·
                                  ${fileSize} MB
                                </small>
                              </div>
                            </div>
                            <div class="pt-1">
                              <a class="btn btn-sm btn-outline-primary" href="/view_file?documentId=${encodeURIComponent(doc.id)}" target="_blank"> View </a>
                            </div>
                          </div>
                        `;
      }
    }

    let paginationHTML = "";

    if (totalPages > 1) {
        const pageNumbers = new Set();

        pageNumbers.add(1);
        pageNumbers.add(totalPages);

        const startPage = Math.max(1, currentPage - 2);
        const endPage = Math.min(totalPages, currentPage + 2);

        for (let page = startPage; page <= endPage; page++) {
            pageNumbers.add(page);
        }

        const visiblePages = [...pageNumbers].sort((a, b) => a - b);

        paginationHTML = `
            <nav class="mt-4" aria-label="Document pagination">
                <ul class="pagination pagination-sm mb-0">
        `;

        paginationHTML += `
            <li class="page-item ${currentPage === 1 ? "disabled" : ""}">
                ${
                    currentPage === 1
                        ? `<span class="page-link">&laquo;</span>`
                        : `<a class="page-link" href="/read_data?id=${id}&page=${currentPage - 1}">&laquo;</a>`
                }
            </li>
        `;

        let previousPage = 0;

        for (const page of visiblePages) {
            if (previousPage > 0 && page - previousPage > 1) {
                paginationHTML += `
                    <li class="page-item disabled">
                        <span class="page-link">&hellip;</span>
                    </li>
                `;
            }

            paginationHTML += `
                <li class="page-item ${page === currentPage ? "active" : ""}">
                    <a class="page-link" href="/read_data?id=${id}&page=${page}">
                        ${page}
                    </a>
                </li>
            `;

            previousPage = page;
        }

        paginationHTML += `
            <li class="page-item ${currentPage === totalPages ? "disabled" : ""}">
                ${
                    currentPage === totalPages
                        ? `<span class="page-link">&raquo;</span>`
                        : `<a class="page-link" href="/read_data?id=${id}&page=${currentPage + 1}">&raquo;</a>`
                }
            </li>
        `;

        paginationHTML += `
                </ul>
            </nav>
        `;
    }

    return res.render("read_data.ejs", {
        integration,
        workflowProgress,
        totalDocuments,
        totalSize,
        documentsHTML,
        paginationHTML,
        successMessage: req.flash("success")[0] || "",
        errorMessage: req.flash("error")[0] || ""
    });
  } catch (err) {
    console.error("GET /read_data error:", err);
    return res.status(500).send("Gagal membaca data integrasi.");
  }
});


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

    const workflowProgress =
        await getIntegrationWorkflowProgress(id);

    if (!integration) {
      return res.status(404).send("Data integrasi tidak ditemukan.");
    }

    const activeStage = workflowProgress.activeStage;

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

            rowsData += `<option value="${currentApiName}" ${isSelected}>${currentApiName}</option>`;
        }
    }

    let documentsHTML = "";

    if (documents.length === 0) {
      documentsHTML = `<p class="text-muted text-center py-4">
                         There are no documents yet.
                       </p>`;
    } else {
      for (let i = 0; i < documents.length; i++) {
        const doc = documents[i];

        const fileSize = (Number(doc.file_size) / (1024 * 1024)).toFixed(2);

        documentsHTML += `<div class="doc-row main-doc-item">
                            <div class="d-flex align-items-start w-100">
                              <div class="font-weight-bold text-muted mr-3" style="font-size: 16px; min-width: 25px;" >
                                ${i + 1}.
                              </div>

                              <div class="flex-fill">
                                <div class="d-flex align-items-start w-100 mb-1">
                                  <div>
                                    <div class="font-weight-bold document-name" style="font-size: 16px;">
                                      ${escapeHTML(doc.document_name)}
                                    </div>
                                    <div class="small text-muted mb-1">
                                      ${escapeHTML(doc.original_filename)}
                                      · ${fileSize} MB
                                    </div>
                                  </div>

                                  <label class="text-danger small mb-0 font-weight-bold d-flex align-items-center ml-auto pt-1" style="cursor: pointer; user-select: none; flex-shrink: 0;" >
                                    <input type="checkbox" name="deleteDocumentIds" value="${encodeURIComponent(doc.id)}" class="delete-doc mr-1" style="cursor: pointer;" >
                                    Delete
                                  </label>
                                </div>

                                <a class="small font-weight-bold d-block mb-3" href="/view_file?documentId=${encodeURIComponent(doc.id)}" target="_blank" >
                                  View Document
                                </a>

                                <div class="w-100">
                                  <label class="small font-weight-bold mb-2 text-dark"> Replace (optional) </label>
                                  <div class="custom-file w-100">
                                    <input type="file" class="custom-file-input replacement-file" id="replace_${doc.id}" name="replacementFiles" data-id="${doc.id}" accept="${uploadConfig.allowedAccept}" >
                                    <label class="custom-file-label small text-muted" for="replace_${doc.id}" style="border-color: #ced4da; background-color: #fff;" >
                                      Choose file or drag here...
                                    </label>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>`;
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
            // =====================================================
            // 1. VALIDASI ID INTEGRASI
            // =====================================================

            if (!Number.isSafeInteger(id) || id <= 0) {
                return res.status(400).send(
                    "ID integrasi tidak valid."
                );
            }

            // =====================================================
            // 2. VALIDASI AKSES INTEGRASI
            // =====================================================

            const integration = await getIntegration(id, req);

            if (!integration) {
                return res.status(404).send(
                    "Data integrasi tidak ditemukan."
                );
            }

            // =====================================================
            // 3. AMBIL FILE YANG DIKIRIM
            // =====================================================

            const newFiles = req.files?.newDocuments || [];
            const replacementFiles = req.files?.replacementFiles || [];

            const totalFiles = [
                ...newFiles,
                ...replacementFiles
            ];

            const config = req.uploadConfig;

            // =====================================================
            // 4. VALIDASI FILE
            // =====================================================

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

            // =====================================================
            // 5. VALIDASI DATA INTEGRASI
            // =====================================================

            const institution = text(
                req.body.institutionName,
                256
            );

            const apiName = text(
                req.body.integrationType,
                128
            );

            if (!institution || !apiName) {
                throw new Error(
                    "Nama mitra dan API Name wajib diisi."
                );
            }

            // =====================================================
            // 6. AMBIL DATA WORKFLOW STAGE AKTIF
            //    Hanya diperlukan jika ada file baru.
            // =====================================================

            let workflowProgress = null;
            let activeStage = null;
            let activeDocumentMap = new Map();

            if (newFiles.length > 0) {
                workflowProgress =
                    await getIntegrationWorkflowProgress(id);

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

            // =====================================================
            // 7. AMBIL ID DOKUMEN YANG DIHAPUS
            // =====================================================

            const deleteIds = ensureArray(
                req.body.deleteDocumentIds
            ).map(Number);

            const replacementIds = ensureArray(
                req.body.replacementDocumentIds
            ).map(Number);

            // =====================================================
            // 8. AMBIL WORKFLOW DOCUMENT ID FILE BARU
            // =====================================================

            const newWorkflowDocumentIds = ensureArray(
                req.body.newWorkflowDocumentIds
            ).map(value => String(value).trim());

            // =====================================================
            // 9. VALIDASI ID PENGHAPUSAN
            // =====================================================

            for (const docId of deleteIds) {
                if (!Number.isSafeInteger(docId) || docId <= 0) {
                    throw new Error(
                        "ID dokumen yang akan dihapus tidak valid."
                    );
                }
            }

            // =====================================================
            // 10. VALIDASI ID PENGGANTIAN
            // =====================================================

            for (const docId of replacementIds) {
                if (!Number.isSafeInteger(docId) || docId <= 0) {
                    throw new Error(
                        "ID dokumen pengganti tidak valid."
                    );
                }
            }

            // =====================================================
            // 11. CEK DUPLIKASI ID
            // =====================================================

            if (new Set(deleteIds).size !== deleteIds.length) {
                throw new Error(
                    "Terdapat ID dokumen penghapusan yang duplikat."
                );
            }

            if (
                new Set(replacementIds).size !==
                replacementIds.length
            ) {
                throw new Error(
                    "Terdapat ID dokumen pengganti yang duplikat."
                );
            }

            // =====================================================
            // 12. CEK KONFLIK HAPUS DAN GANTI
            // =====================================================

            for (const docId of replacementIds) {
                if (deleteIds.includes(docId)) {
                    throw new Error(
                        "Dokumen yang sama tidak bisa dihapus dan diganti sekaligus."
                    );
                }
            }

            // =====================================================
            // 13. VALIDASI JUMLAH FILE PENGGANTI
            // =====================================================

            if (replacementIds.length !== replacementFiles.length) {
                throw new Error(
                    "Jumlah ID dokumen pengganti tidak sesuai dengan jumlah file."
                );
            }

            // =====================================================
            // 14. VALIDASI JUMLAH JENIS DOKUMEN BARU
            // =====================================================

            if (
                newWorkflowDocumentIds.length !==
                newFiles.length
            ) {
                throw new Error(
                    "Jumlah jenis dokumen tidak sesuai dengan jumlah file baru."
                );
            }

            // =====================================================
            // 15. VALIDASI JENIS DOKUMEN TERHADAP ACTIVE STAGE
            // =====================================================

            const selectedDocuments = [];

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

                selectedDocuments.push(selectedDocument);
            }

            // =====================================================
            // 16. CEK PERUBAHAN DATA
            // =====================================================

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

            // =====================================================
            // 17. SIAPKAN FOLDER STORAGE
            // =====================================================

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

            // =====================================================
            // 18. MULAI TRANSAKSI DATABASE
            // =====================================================

            client = await db.connect();

            await client.query("BEGIN");

            transactionStarted = true;

            // =====================================================
            // 19. UPDATE INFORMASI INTEGRASI
            // =====================================================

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

            // =====================================================
            // 20. HAPUS DOKUMEN YANG DIPILIH
            // =====================================================

            if (deleteIds.length > 0) {
                const deleted = await client.query(
                    `
                    DELETE FROM uploaded_documents
                    WHERE upload_document_id = $1
                      AND id = ANY($2::int[])
                    RETURNING stored_filename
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
            }

            // =====================================================
            // 21. GANTI FILE DOKUMEN
            // =====================================================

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

            // =====================================================
            // 22. SIMPAN FILE BARU
            // =====================================================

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

            // =====================================================
            // 23. COMMIT TRANSAKSI
            // =====================================================

            await client.query("COMMIT");

            transactionStarted = false;

            // =====================================================
            // 24. HAPUS FILE FISIK LAMA
            //    Dilakukan setelah database berhasil COMMIT.
            // =====================================================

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

            // =====================================================
            // 25. NOTIFIKASI BERHASIL
            // =====================================================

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

            // =====================================================
            // 26. SIMPAN SESSION DAN REDIRECT
            // =====================================================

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

            // =====================================================
            // 27. ROLLBACK DATABASE
            // =====================================================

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

            // =====================================================
            // 28. BERSIHKAN FILE BARU JIKA TRANSAKSI GAGAL
            // =====================================================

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

            // =====================================================
            // 29. KIRIM PESAN ERROR
            // =====================================================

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
            // =====================================================
            // 30. BERSIHKAN FILE TEMPORARY
            // =====================================================

            await cleanupTemporaryFiles([
                ...(req.files?.newDocuments || []),
                ...(req.files?.replacementFiles || [])
            ]);

            // =====================================================
            // 31. RELEASE DATABASE CLIENT
            // =====================================================

            client?.release();
        }
    }
);


router.post("/delete_file", checkAuth, async (req, res) => {
  try {
    const id = Number(req.query.id);
    const docId = Number(req.query.documentId);

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      !Number.isInteger(docId) ||
      docId <= 0
    ) {
      return res.status(400).send("Parameter tidak valid.");
    }

    const integration = await getIntegration(id, req);

    if (!integration) {
      return res.status(404).send("Data integrasi tidak ditemukan.");
    }

    const workflowProgress = await getIntegrationWorkflowProgress(id);

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `DELETE FROM uploaded_documents
         WHERE id = $1
           AND upload_document_id = $2
         RETURNING stored_filename`,
        [docId, id]
      );

      if (!result.rows[0]) {
        await client.query("ROLLBACK");
        return res.status(404).send("Dokumen tidak ditemukan.");
      }

      await client.query(
          `UPDATE upload_document
          SET updated_at = $1
          WHERE id = $2`,
          [
              getWIBTimestamp(),
              id
          ]
      );

      await client.query("COMMIT");

      await fs.unlink(
        path.join(
          STORAGE_ROOT,
          integration.folder_name,
          result.rows[0].stored_filename
        )
      ).catch(err => {
        if (err.code !== "ENOENT") {
          console.error("Gagal menghapus file fisik:", err);
        }
      });

      req.flash("success", "Dokumen berhasil dihapus.");
      return res.redirect(`/read_data?id=${id}`);

    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }

  } catch (err) {
    console.error("POST /delete_file error:", err);
    return res.status(500).send("Gagal menghapus dokumen.");
  }
});


router.post("/delete", checkAuth, async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const idQuery = req.body.id;

    if (typeof idQuery !== "string" || !idQuery.trim()) {
      return res.status(400).send("ID tidak valid.");
    }

    const idStrings = idQuery.split(",");
    const ids = [];

    for (const str of idStrings) {
      const parsedId = Number(str.trim());

      if (!Number.isInteger(parsedId) || parsedId <= 0) {
        return res.status(400).send("ID tidak valid.");
      }

      ids.push(parsedId);
    }

    if (new Set(ids).size !== ids.length) {
      return res.status(400).send("Terdapat ID yang duplikat.");
    }

    client = await db.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const result = await client.query(
      `SELECT id, folder_name
       FROM upload_document
       WHERE id = ANY($1::int[])
         AND ($2 = 'admin' OR user_id = $3)
       FOR UPDATE`,
      [
        ids,
        req.session.role,
        req.session.userId
      ]
    );

    if (result.rows.length !== ids.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(403).send(
        "Sebagian data tidak ditemukan atau Anda tidak memiliki akses untuk menghapusnya."
      );
    }

    const foldersToDelete = result.rows
      .map(row => row.folder_name)
      .filter(Boolean);

    const deleteResult = await client.query(
      `DELETE FROM upload_document
       WHERE id = ANY($1::int[])
       RETURNING id`,
      [ids]
    );

    if (deleteResult.rowCount !== ids.length) {
      throw new Error("Jumlah data yang terhapus tidak sesuai.");
    }

    await client.query("COMMIT");
    transactionStarted = false;

    let cleanupFailed = false;

    for (const folderName of foldersToDelete) {
      if (
        typeof folderName !== "string" ||
        path.basename(folderName) !== folderName
      ) {
        cleanupFailed = true;

        console.error(
          "Nama folder tidak valid:",
          folderName
        );

        continue;
      }

      const folderPath = path.join(
        STORAGE_ROOT,
        folderName
      );

      try {
        await fs.rm(folderPath, {
          recursive: true,
          force: true
        });
      } catch (cleanupError) {
        cleanupFailed = true;

        console.error(
          `Gagal menghapus folder ${folderName}:`,
          cleanupError
        );
      }
    }

    const successMessage = ids.length > 1
      ? `${ids.length} data integrasi berhasil dihapus.`
      : "Data integrasi berhasil dihapus.";

    req.flash("success", successMessage);

    if (cleanupFailed) {
      req.flash(
        "error",
        "Data berhasil dihapus dari database, tetapi sebagian file fisik gagal dibersihkan. Hubungi administrator."
      );
    }

    return res.redirect("/");

  } catch (err) {
    console.error("POST /delete error:", err);

    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
        transactionStarted = false;

      } catch (rollbackError) {
        console.error(
          "Gagal melakukan rollback penghapusan:",
          rollbackError
        );
      }
    }

    return res.status(500).send(
      "Terjadi kesalahan saat menghapus data integrasi."
    );

  } finally {
    client?.release();
  }
});

export default router;
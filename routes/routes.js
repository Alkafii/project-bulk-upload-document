import express from "express";
import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";
import * as archiver from "archiver";
import bcrypt from "bcrypt";
import rateLimit from "express-rate-limit";
import { randomUUID } from "node:crypto";
import upload from "../middleware/upload.js";

import {
    getUploadConfig,
    UPLOAD_MESSAGES,
    getUploadMessage
} from "../config/uploadConfig.js";

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: "Terlalu banyak percobaan login. Silakan coba kembali setelah 15 menit."
});

const STORAGE_ROOT = path.resolve(process.cwd(), "data", "uploaded_file");

function checkAuth(req, res, next) {
  if (req.session?.userId) return next();
  return res.redirect("/login");
}

function checkAdmin(req, res, next) {
    if (!req.session?.userId) {
        return res.redirect("/login");
    }

    if (req.session.role !== "admin") {
        req.flash(
            "error",
            "Anda tidak memiliki akses untuk mengubah konfigurasi upload."
        );

        return res.redirect("/");
    }

    return next();
}

function isAlreadyLoggedIn(req, res, next) {
  if (req.session?.userId) return res.redirect("/");
  next();
}

function text(value, max = 255) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function safeOriginalName(name) {
  return path.basename(String(name || "document"))
    .replace(/[\/\\]/g, "_")
    .replace(/[\x00-\x1f\x7f]/g, "")
    .slice(0, 255) || "document";
}

function displayNameFromFile(filename) {
  return path.basename(filename, path.extname(filename))
    .replace(/[_-]+/g, " ")
    .trim();
}

function ensureArray(value) {
  return Array.isArray(value) ? value : (value == null ? [] : [value]);
}

async function cleanupTemporaryFiles(files = []) {
    for (const file of files) {
        if (!file?.path) continue;

        try {
            await fs.unlink(file.path);
        } catch (error) {
            if (error.code !== "ENOENT") {
                console.error(
                    "Gagal membersihkan file sementara:",
                    error
                );
            }
        }
    }
}

async function validateFileSignatures(files = []) {
    const oleSignature = Buffer.from([
        0xD0, 0xCF, 0x11, 0xE0,
        0xA1, 0xB1, 0x1A, 0xE1
    ]);

    for (const file of files) {
        const extension = path.extname(
            file.originalname || ""
        ).toLowerCase();

        const buffer = await fs.readFile(file.path);

        if (buffer.length === 0) {
            throw new Error(
                getUploadMessage("emptyFile")
            );
        }

        let validSignature = false;

        if (extension === ".pdf") {
            validSignature = buffer.subarray(0, 5).equals(
                Buffer.from("%PDF-")
            );
        } else if (extension === ".doc" || extension === ".xls") {
            validSignature = buffer.subarray(0, 8).equals(
                oleSignature
            );
        } else if (extension === ".docx" || extension === ".xlsx") {
            const signature = buffer.subarray(0, 4);

            validSignature =
                signature.equals(Buffer.from([0x50, 0x4B, 0x03, 0x04])) ||
                signature.equals(Buffer.from([0x50, 0x4B, 0x05, 0x06])) ||
                signature.equals(Buffer.from([0x50, 0x4B, 0x07, 0x08]));
        } else if (extension === ".csv") {
            try {
                if (buffer.includes(0x00)) {
                    throw new Error("File bukan CSV teks.");
                }

                new TextDecoder("utf-8", {
                    fatal: true
                }).decode(buffer);

                validSignature = true;
            } catch {
                validSignature = false;
            }
        }
        
        if (!validSignature) {
            throw new Error(
                getUploadMessage("invalidFileContent")
            );
        }
    }
}

async function validateUploadBatch(files, config) {

    if (!files?.length) {
        throw new Error(
            getUploadMessage("noFileSelected")
        );
    }

    if (files.length > config.maxFiles) {
        throw new Error(
            getUploadMessage("maxFilesExceeded", {
                maxFiles: config.maxFiles
            })
        );
    }

    const total = files.reduce(
        (sum, file) => sum + file.size,
        0
    );

    if (total > config.maxTotalSize) {
        throw new Error(
            getUploadMessage("totalSizeExceeded", {
                maxTotalMB: config.maxTotalMB
            })
        );
    }

    for (const file of files) {

        if (file.size > config.maxFileSize) {
            throw new Error(
                getUploadMessage("fileTooLarge", {
                    maxMB: config.maxMB
                })
            );
        }

        const extension = path
            .extname(file.originalname || "")
            .toLowerCase();

        if (!config.allowedExtensions.includes(extension)) {
            throw new Error(
                getUploadMessage("unsupportedExtension", {
                    formats: config.allowedFormatLabel
                })
            );
        }

    }

    await validateFileSignatures(files);

}


async function writeUploadedFile(file, folderPath) {
    const originalName = safeOriginalName(file.originalname);
    const extension = path.extname(originalName).toLowerCase();

    const storedFilename = `${randomUUID()}${extension}`;

    const destinationPath = path.join(
        folderPath,
        storedFilename
    );

    await fs.rename(file.path, destinationPath);

    return {
        document_name: "",
        original_filename: originalName,
        stored_filename: storedFilename,
        mime_type: file.mimetype,
        file_size: file.size
    };
}

async function insertDocument(client, integrationId, metadata, documentName) {
  await client.query(
    `INSERT INTO uploaded_documents
      (upload_document_id, document_name, original_filename, stored_filename, mime_type, file_size)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      integrationId,
      text(documentName, 255) || displayNameFromFile(metadata.original_filename),
      metadata.original_filename,
      metadata.stored_filename,
      metadata.mime_type,
      metadata.file_size
    ]
  );
}

function escapeHTML(value) {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).replace(/[&<>"']/g, function (char) {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[char];
  });
}

async function getIntegration(id, req) {
  const result = await db.query(
    `SELECT *
     FROM upload_document
     WHERE id = $1
       AND ($2 = 'admin' OR user_id = $3)`,
    [id, req.session.role, req.session.userId]
  );

  return result.rows[0] || null;
}

function flashError(req, res, message, url) {
  req.flash("error", message);
  return res.redirect(url);
}

router.get("/", checkAuth, async (req, res) => {
    try {
        const isAdmin = req.session.role === "admin";

        const result = await db.query(`SELECT i.*, u.username AS created_by, COUNT(d.id)::int AS uploaded_count,
                COALESCE(SUM(d.file_size), 0)::bigint AS total_file_size
             FROM upload_document i
             LEFT JOIN users u
                ON u.id = i.user_id
             LEFT JOIN uploaded_documents d
                ON d.upload_document_id = i.id
             WHERE ($1 = 'admin' OR i.user_id = $2)
             GROUP BY i.id, u.username
             ORDER BY i.id DESC`,
            [
                req.session.role,
                req.session.userId
            ]
        );

        const integrations = result.rows;

        let tableRows = "";

        if (integrations.length === 0) {
            const columnCount = isAdmin ? 9 : 8;

            tableRows = `<tr>
                            <td colspan="${columnCount}" class="p-0 bg-white">
                                <div class="row no-gutters p-4 text-center bg-white text-muted justify-content-center">
                                    No integration data available.
                                </div>
                            </td>
                         </tr>`;
        } else {
            for (let i = 0; i < integrations.length; i++) {
                const item = integrations[i];

                const sizeMB = (
                    Number(item.total_file_size || 0) /
                    (1024 * 1024)
                ).toFixed(2);

                let createdAt = "-";

                if (item.created_at) {
                    createdAt = new Date(item.created_at).toLocaleString(
                        "id-ID",
                        { timeZone: "Asia/Jakarta" }
                    );
                }

                let updatedAt = "-";

                if (item.updated_at) {
                    updatedAt = new Date(item.updated_at).toLocaleString(
                        "id-ID",
                        { timeZone: "Asia/Jakarta" }
                    );
                }

                const createdBy = item.created_by || "Unknown";

                const searchableValues = [
                    item.name,
                    item.api_name,
                    item.va_type || "",
                    createdAt,
                    updatedAt,
                    ...(isAdmin ? [createdBy] : [])
                ];

                tableRows += `<tr
                                  class="align-middle"
                                  data-search="${escapeHTML(searchableValues.join(" "))}"
                              >
                                  <td class="pl-4 align-middle" style="width: 90px;">
                                      <div class="d-flex align-items-center justify-content-start">
                                          <div
                                              style="width: 32px;"
                                              class="text-left d-flex align-items-center"
                                          >
                                              <input
                                                  class="form-check-input check"
                                                  type="checkbox"
                                                  id="check_${item.id}"
                                                  value="${item.id}"
                                                  data-name="${escapeHTML(item.name)}"
                                                  style="position: static; margin: 0; flex-shrink: 0;"
                                              >
                                          </div>

                                          <span class="font-weight-bold text-muted pl-1">
                                              ${i + 1}
                                          </span>
                                      </div>
                                  </td>

                                  <td class="font-weight-bold">
                                      ${escapeHTML(item.name)}
                                  </td>

                                  <td>
                                      ${escapeHTML(item.api_name)}
                                      ${escapeHTML(item.va_type || "")}
                                  </td>

                                  ${
                                      isAdmin
                                          ? `
                                              <td>
                                                  <span class="badge badge-light border px-2 py-1">
                                                      ${escapeHTML(createdBy)}
                                                  </span>
                                              </td>
                                          `
                                          : ""
                                  }

                                  <td>${escapeHTML(createdAt)}</td>

                                  <td>${escapeHTML(updatedAt)}</td>

                                  <td class="text-center">
                                      <span class="badge badge-primary px-2 py-1">
                                          ${(() => {
                                              const count = Number(item.uploaded_count || 0);

                                              return `${count} ${
                                                  count <= 1 ? "Document" : "Documents"
                                              }`;
                                          })()}
                                      </span>
                                  </td>

                                  <td class="text-center">
                                      ${sizeMB} MB
                                  </td>

                                  <td class="text-nowrap text-center pr-4">
                                      <a
                                          href="/read_data?id=${encodeURIComponent(item.id)}"
                                          class="btn btn-sm btn-outline-primary mr-1"
                                      >
                                          View
                                      </a>
                                  </td>
                              </tr>`;
            }
        }

        const successMessage = req.flash("success")[0] || "";
        const errorMessage = req.flash("error")[0] || "";

        return res.render("index.ejs", {
            tableRows,
            successMessage,
            errorMessage,
            isAdmin
        });

    } catch (err) {
        console.error("GET / error:", err);

        return res.status(500).send(
            "Gagal mengambil data integrasi."
        );
    }
});


router.get("/upload", checkAuth, async (req, res) => {
    try {
        const config = await getUploadConfig();
        const result = (await db.query("SELECT id, api_name FROM api_name ORDER BY id ASC;")).rows;

        let rowsData = "";
        if (result.length > 0) {
            for (let i = 0; i < result.length; i++) {
                rowsData += `<option value="${result[i].api_name}">${result[i].api_name}</option>`;
            }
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

            rowsData: rowsData
        });

    } catch (err) {
        console.error("GET /upload error:", err);
        return res.status(500).send(
            "Gagal mengambil konfigurasi upload."
        );
    }
});


router.post( "/upload", checkAuth, upload.array("documents"), async (req, res) => {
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

      const documentNames = ensureArray(req.body.documentNames).map((name) =>
        text(name, 255),
      );

      if (!institution || !apiName) {
        throw new Error("Nama mitra (Partner Name) dan API Name wajib diisi.");
      }

      if (documentNames.length !== files.length) {
        throw new Error(
          "Jumlah nama dokumen tidak sesuai dengan berkas yang dipilih.",
        );
      }

      for (const docName of documentNames) {
          if (!docName) {
              throw new Error(getUploadMessage("emptyDocumentName"));
          }
      }

      await fs.mkdir(folderPath, {
        recursive: true,
      });

      folderCreated = true;

      client = await db.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      const integrationResult = await client.query(
        `INSERT INTO upload_document
          (name, api_name, folder_name, user_id, created_at, updated_at)
        VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id`,
        [
          institution,
          apiName,
          folderName,
          req.session.userId
        ]
      );
      
      const integrationId = integrationResult.rows[0].id;
      
      for (let i = 0; i < files.length; i++) {
        const metadata = await writeUploadedFile(files[i], folderPath);

        await insertDocument(
          client,
          integrationId,
          metadata,
          documentNames[i],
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
      paginationHTML += `<nav class="mt-4" aria-label="Document pagination">
                           <ul class="pagination pagination-sm justify-content-left mb-0">`;

      let previousClass = "";

      if (currentPage === 1) {
        previousClass = "disabled";
      }

      paginationHTML += `<li class="page-item ${previousClass}">
                           <a class="page-link" href="/read_data?id=${id}&page=${currentPage - 1}" >
                              &laquo;
                           </a>
                         </li>`;

      for (let page = 1; page <= totalPages; page++) {
        let activeClass = "";

        if (page === currentPage) {
          activeClass = "active";
        }

        paginationHTML += `<li class="page-item ${activeClass}">
                             <a class="page-link" href="/read_data?id=${id}&page=${page}">
                                ${page}
                             </a>
                           </li>`;
      }

      let nextClass = "";

      if (currentPage === totalPages) {
        nextClass = "disabled";
      }

      paginationHTML += `<li class="page-item ${nextClass}">
                            <a class="page-link" href="/read_data?id=${id}&page=${currentPage + 1}" >
                              &raquo;
                            </a>
                         </li>`;

      paginationHTML += `
          </ul>
        </nav>
      `;
    }

    return res.render("read_data.ejs", {
        integration,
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

    if (!integration) {
      return res.status(404).send("Data integrasi tidak ditemukan.");
    }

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
        const isSelectedDefault = !integration.api_name ? 'selected' : '';
        rowsData = `<option value="" disabled ${isSelectedDefault}>-- Select API Name --</option>`;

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


router.post("/update_data", checkAuth, upload.fields([
        { name: "newDocuments" },
        { name: "replacementFiles" }
    ]),
  async (req, res) => {
    const id = Number(req.query.id);
    const redirectUrl = `/update_data?id=${encodeURIComponent(id)}`;
    let client;
    let folderPath;
    const filesWritten = [];
    const filesToDelete = [];
    let deletedCount = 0;
    let transactionStarted = false;

    try {
      if (!Number.isInteger(id) || id <= 0) return res.status(400).send("ID integrasi tidak valid.");

      const integration = await getIntegration(id, req);
      if (!integration) return res.status(404).send("Data integrasi tidak ditemukan.");

      const newFiles = req.files?.newDocuments || [];
      const replacementFiles = req.files?.replacementFiles || [];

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

      const institution = text(req.body.institutionName, 256);
      const apiName = text(req.body.integrationType, 128);
      if (!institution || !apiName) throw new Error("Nama mitra dan API Name wajib diisi.");

      const deleteIds = ensureArray(req.body.deleteDocumentIds)
        .map(Number);

      const replacementIds = ensureArray(
        req.body.replacementDocumentIds
      ).map(Number);

      const newNames = ensureArray(req.body.newDocumentNames)
        .map(name => text(name, 255));

      for (const docId of deleteIds) {
        if (!Number.isInteger(docId) || docId <= 0) {
          throw new Error("ID dokumen yang akan dihapus tidak valid.");
        }
      }

      for (const docId of replacementIds) {
        if (!Number.isInteger(docId) || docId <= 0) {
          throw new Error("ID dokumen pengganti tidak valid.");
        }
      }

      if (new Set(deleteIds).size !== deleteIds.length) {
        throw new Error("Terdapat ID dokumen penghapusan yang duplikat.");
      }

      if (new Set(replacementIds).size !== replacementIds.length) {
        throw new Error("Terdapat ID dokumen pengganti yang duplikat.");
      }

      for (const docId of replacementIds) {
        if (deleteIds.includes(docId)) {
          throw new Error(
            "Dokumen yang sama tidak bisa dihapus dan diganti sekaligus."
          );
        }
      }

      if (replacementIds.length !== replacementFiles.length) {
        throw new Error(
          "Jumlah ID dokumen pengganti tidak sesuai dengan jumlah file."
        );
      }

      if (newNames.length !== newFiles.length) {
        throw new Error(
          "Jumlah nama dokumen baru tidak sesuai dengan jumlah file."
        );
      }

      for (const name of newNames) {
          if (!name) {
              throw new Error(getUploadMessage("emptyDocumentName"));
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

      folderPath = path.join(STORAGE_ROOT, integration.folder_name);
      await fs.mkdir(folderPath, { recursive: true });

      client = await db.connect();
      await client.query("BEGIN");

      transactionStarted = true;

      await client.query(
        `UPDATE upload_document
         SET name = $1, api_name = $2, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [institution, apiName, id]
      );

      if (deleteIds.length > 0) {
          const deleted = await client.query(
              `DELETE FROM uploaded_documents
              WHERE upload_document_id = $1
              AND id = ANY($2::bigint[])
              RETURNING stored_filename`,
              [id, deleteIds]
          );

          deletedCount = deleted.rows.length;

          filesToDelete.push( ...deleted.rows.map(row => row.stored_filename) );
      }

      for (let i = 0; i < replacementFiles.length; i++) {
        const docId = Number(replacementIds[i]);
        if (!Number.isInteger(docId) || docId <= 0) throw new Error("ID dokumen pengganti tidak valid.");

        const old = await client.query( `SELECT stored_filename FROM uploaded_documents WHERE id = $1 AND upload_document_id = $2 FOR UPDATE`, [docId, id] );
        if (!old.rows[0]) throw new Error("Dokumen yang akan diganti tidak ditemukan.");

        const metadata = await writeUploadedFile(replacementFiles[i], folderPath);
        filesWritten.push(metadata.stored_filename);
        await client.query( `UPDATE uploaded_documents SET original_filename = $1, stored_filename = $2, mime_type = $3, file_size = $4, created_at = CURRENT_TIMESTAMP WHERE id = $5 AND upload_document_id = $6`, [metadata.original_filename, metadata.stored_filename, metadata.mime_type, metadata.file_size, docId, id] );
        filesToDelete.push(old.rows[0].stored_filename);
      }

      for (let i = 0; i < newFiles.length; i++) {
        const metadata = await writeUploadedFile(newFiles[i], folderPath);
        filesWritten.push(metadata.stored_filename);
        await insertDocument(client, id, metadata, newNames[i]);
      }

      await client.query("COMMIT");

      transactionStarted = false;

      for (const filename of filesToDelete) {
        await fs.unlink(path.join(folderPath, filename)).catch(err => {
          if (err.code !== "ENOENT") console.error("Gagal membersihkan file lama:", err);
        });
      }

      let successMessage = "Perubahan dokumen berhasil disimpan.";
      if (deletedCount > 0) {
          successMessage = `${deletedCount} dokumen berhasil dihapus.`;
      }

      req.flash("success", successMessage);

      req.session.save(function (err) {
          if (err) {
              console.error("Gagal menyimpan session:", err);

              return res.status(500).json({
                  message: "Dokumen berhasil diproses, tetapi gagal menyimpan pesan notifikasi."
              });
          }

          return res.status(200).json({
              success: true,
              redirectUrl: `/read_data?id=${id}`
          });
      });
    } catch (err) {
        console.error("POST /update_data error:", err);

        let rollbackSucceeded = false;

        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");

                transactionStarted = false;
                rollbackSucceeded = true;

                console.log("Database rollback berhasil.");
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
                    await fs.unlink(path.join(folderPath, filename));
                    console.log(`File baru dibersihkan: ${filename}`);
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
            err.message || "Gagal memperbarui dokumen.";

        if (req.get("X-Requested-With") === "XMLHttpRequest") {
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
         SET updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [id]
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

        console.log("Rollback penghapusan berhasil.");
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


router.get("/add_api", checkAdmin, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, api_name
             FROM api_name
             ORDER BY api_name ASC`
        );

        let rowsData = "";

        if (result.rows.length === 0) {
            rowsData = `
                <tr id="apiEmptyDatabaseRow">
                    <td colspan="3" class="text-center text-muted py-5">
                        No registered API names found.
                    </td>
                </tr>
            `;
        } else {
            for (let i = 0; i < result.rows.length; i++) {
                const item = result.rows[i];

                rowsData += `
                    <tr
                        data-api-row
                        data-search="${escapeHTML(item.api_name.toLocaleLowerCase("id-ID"))}"
                    >
                        <td class="text-center text-muted api-row-number">
                            ${i + 1}
                        </td>

                        <td>
                            <span class="font-weight-semibold">
                                ${escapeHTML(item.api_name)}
                            </span>
                        </td>

                        <td class="text-center text-nowrap">
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-primary mr-1"
                                data-toggle="modal"
                                data-target="#modalEditApi"
                                data-id="${item.id}"
                                data-name="${escapeHTML(item.api_name)}"
                                aria-label="Edit ${escapeHTML(item.api_name)}"
                            >
                                Edit
                            </button>

                            <button
                                type="button"
                                class="btn btn-sm btn-outline-danger"
                                data-toggle="modal"
                                data-target="#modalDeleteApi"
                                data-id="${item.id}"
                                data-name="${escapeHTML(item.api_name)}"
                                aria-label="Delete ${escapeHTML(item.api_name)}"
                            >
                                Delete
                            </button>
                        </td>
                    </tr>
                `;
            }
        }

        return res.render("add_api.ejs", {
            rowsData,
            dataLength: result.rows.length,
            successMessage: req.flash("success")[0] || "",
            errorMessage: req.flash("error")[0] || ""
        });

    } catch (err) {
        console.error("GET /add_api error:", err);

        return res.status(500).send(
            "Gagal mengambil daftar API Name."
        );
    }
});


router.post("/add_api", checkAdmin, async (req, res) => {
    try {
        const apiName = typeof req.body.apiName === "string"
            ? req.body.apiName.trim()
            : "";

        if (!apiName) {
            return flashError(
                req, res,
                "API Name tidak boleh kosong.",
                "/add_api"
            );
        }

        if (apiName.length > 150) {
            return flashError(
                req, res,
                "API Name maksimal 150 karakter.",
                "/add_api"
            );
        }

        const duplicate = await db.query(
            `SELECT id
             FROM api_name
             WHERE LOWER(TRIM(api_name)) = LOWER($1)
             LIMIT 1`,
            [apiName]
        );

        if (duplicate.rows.length > 0) {
            return flashError(
                req, res,
                "API Name tersebut sudah terdaftar.",
                "/add_api"
            );
        }

        await db.query(
            `INSERT INTO api_name (api_name)
             VALUES ($1)`,
            [apiName]
        );

        req.flash(
            "success",
            "API Name berhasil ditambahkan."
        );

        return res.redirect("/add_api");

    } catch (err) {
        console.error("POST /add_api error:", err);

        if (err.code === "23505") {
            return flashError(
                req, res,
                "API Name tersebut sudah terdaftar.",
                "/add_api"
            );
        }

        return flashError(
            req, res,
            "Terjadi kesalahan saat menambahkan API Name.",
            "/add_api"
        );
    }
});


router.post("/add_api/update", checkAdmin, async (req, res) => {
    let client;

    try {
        const id = Number(req.body.id);

        const apiName = typeof req.body.apiName === "string"
            ? req.body.apiName.trim()
            : "";

        if (!Number.isSafeInteger(id) || id <= 0) {
            return flashError(
                req, res,
                "ID API Name tidak valid.",
                "/add_api"
            );
        }

        if (!apiName) {
            return flashError(
                req, res,
                "API Name tidak boleh kosong.",
                "/add_api"
            );
        }

        if (apiName.length > 150) {
            return flashError(
                req, res,
                "API Name maksimal 150 karakter.",
                "/add_api"
            );
        }

        const duplicate = await db.query(
            `SELECT id
             FROM api_name
             WHERE LOWER(TRIM(api_name)) = LOWER($1)
               AND id <> $2
             LIMIT 1`,
            [apiName, id]
        );

        if (duplicate.rows.length > 0) {
            return flashError(
                req, res,
                "API Name tersebut sudah digunakan.",
                "/add_api"
            );
        }

        client = await db.connect();

        await client.query("BEGIN");

        const existing = await client.query(
            `SELECT api_name
             FROM api_name
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (!existing.rows[0]) {
            await client.query("ROLLBACK");

            return flashError(
                req, res,
                "API Name tidak ditemukan.",
                "/add_api"
            );
        }

        const oldApiName = existing.rows[0].api_name;

        await client.query(
            `UPDATE api_name
             SET api_name = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [apiName, id]
        );

        await client.query(
            `UPDATE upload_document
             SET api_name = $1
             WHERE LOWER(TRIM(api_name)) = LOWER($2)`,
            [apiName, oldApiName]
        );

        await client.query("COMMIT");

        req.flash(
            "success",
            "API Name berhasil diperbarui."
        );

        return res.redirect("/add_api");

    } catch (err) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("POST /add_api/update error:", err);

        if (err.code === "23505") {
            return flashError(
                req, res,
                "API Name tersebut sudah terdaftar.",
                "/add_api"
            );
        }

        return flashError(
            req, res,
            "Terjadi kesalahan saat memperbarui API Name.",
            "/add_api"
        );

    } finally {
        client?.release();
    }
});


router.post("/add_api/delete", checkAdmin, async (req, res) => {
    let client;

    try {
        const id = Number(req.body.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return flashError(
                req, res,
                "ID API Name tidak valid.",
                "/add_api"
            );
        }

        client = await db.connect();

        await client.query("BEGIN");

        const existing = await client.query(
            `SELECT id, api_name
             FROM api_name
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (!existing.rows[0]) {
            await client.query("ROLLBACK");

            return flashError(
                req, res,
                "API Name tidak ditemukan.",
                "/add_api"
            );
        }

        const apiName = existing.rows[0].api_name;

        const usage = await client.query(
            `SELECT COUNT(*)::int AS total
             FROM upload_document
             WHERE LOWER(TRIM(api_name)) = LOWER($1)`,
            [apiName]
        );

        if (usage.rows[0].total > 0) {
            await client.query("ROLLBACK");

            return flashError(
                req, res,
                "API Name tidak dapat dihapus karena masih digunakan oleh data integrasi.",
                "/add_api"
            );
        }

        await client.query(
            `DELETE FROM api_name
             WHERE id = $1`,
            [id]
        );

        await client.query("COMMIT");

        req.flash(
            "success",
            "API Name berhasil dihapus."
        );

        return res.redirect("/add_api");

    } catch (err) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("POST /add_api/delete error:", err);

        return flashError(
            req, res,
            "Terjadi kesalahan saat menghapus API Name.",
            "/add_api"
        );

    } finally {
        client?.release();
    }
});


router.get("/upload_config", checkAdmin, async (req, res) => {
    try {
        const settingsResult = await db.query(
            `SELECT
                max_file_mb,
                max_files,
                max_total_mb
             FROM upload_config
             WHERE id = 1`
        );

        const settings = settingsResult.rows[0];

        if (!settings) {
            throw new Error(
                "Konfigurasi upload belum tersedia di database."
            );
        }

        const extensionsResult = await db.query(
            `SELECT
                id,
                extension,
                mime_types,
                is_active
             FROM upload_allowed_extensions
             ORDER BY extension ASC`
        );

        return res.render("upload_config.ejs", {
            settings,
            allowedExtensions: extensionsResult.rows,
            successMessage: req.flash("success")[0] || "",
            errorMessage: req.flash("error")[0] || ""
        });

    } catch (err) {
        console.error("GET /upload_config error:", err);

        req.flash(
            "error",
            "Gagal mengambil konfigurasi upload."
        );

        return res.redirect("/");
    }
});


router.post("/upload_config", checkAdmin, async (req, res) => {
    let client;

    try {
        const maxFileMB = Number(req.body.maxFileMB);
        const maxFiles = Number(req.body.maxFiles);
        const maxTotalMB = Number(req.body.maxTotalMB);

        let activeExtensionIds = req.body.allowedExtensions || [];

        if (!Array.isArray(activeExtensionIds)) {
            activeExtensionIds = [activeExtensionIds];
        }

        activeExtensionIds = [
            ...new Set(
                activeExtensionIds.map(Number)
            )
        ];

        if (
            !Number.isSafeInteger(maxFileMB) ||
            !Number.isSafeInteger(maxFiles) ||
            !Number.isSafeInteger(maxTotalMB) ||
            maxFileMB <= 0 ||
            maxFiles <= 0 ||
            maxTotalMB <= 0
        ) {
            return flashError(
                req,
                res,
                "Semua konfigurasi harus berupa angka bulat lebih dari 0.",
                "/upload_config"
            );
        }

        if (maxTotalMB < maxFileMB) {
            return flashError(
                req,
                res,
                "Max Total MB tidak boleh lebih kecil dari Max MB per file.",
                "/upload_config"
            );
        }

        if (activeExtensionIds.length === 0) {
            return flashError(
                req,
                res,
                "Pilih setidaknya satu ekstensi dokumen yang diperbolehkan.",
                "/upload_config"
            );
        }

        if (
            activeExtensionIds.some(
                id => !Number.isSafeInteger(id) || id <= 0
            )
        ) {
            return flashError(
                req,
                res,
                "Data ekstensi dokumen tidak valid.",
                "/upload_config"
            );
        }

        client = await db.connect();

        await client.query("BEGIN");

        const extensionCheck = await client.query(
            `SELECT id
             FROM upload_allowed_extensions
             WHERE id = ANY($1::int[])`,
            [activeExtensionIds]
        );

        if (
            extensionCheck.rows.length !== activeExtensionIds.length
        ) {
            throw new Error(
                "Terdapat ekstensi dokumen yang tidak ditemukan."
            );
        }

        const settingsUpdate = await client.query(
            `UPDATE upload_config
             SET
                max_file_mb = $1,
                max_files = $2,
                max_total_mb = $3,
                updated_at = CURRENT_TIMESTAMP
             WHERE id = 1
             RETURNING id`,
            [
                maxFileMB,
                maxFiles,
                maxTotalMB
            ]
        );

        if (settingsUpdate.rowCount === 0) {
            throw new Error(
                "Data konfigurasi upload tidak ditemukan."
            );
        }

        await client.query(
            `UPDATE upload_allowed_extensions
             SET is_active = FALSE`
        );

        await client.query(
            `UPDATE upload_allowed_extensions
             SET is_active = TRUE
             WHERE id = ANY($1::int[])`,
            [activeExtensionIds]
        );

        await client.query("COMMIT");

        req.flash(
            "success",
            "Konfigurasi upload berhasil diperbarui."
        );

        return res.redirect("/upload_config");

    } catch (err) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("POST /upload_config error:", err);

        return flashError(
            req,
            res,
            err.message || "Gagal memperbarui konfigurasi upload.",
            "/upload_config"
        );

    } finally {
        client?.release();
    }
});


router.get("/login", isAlreadyLoggedIn, (req, res) => {
    const expiredMessage = req.query.expired === "1"
        ? "Sesi Anda berakhir. Silakan login kembali."
        : "";

    res.render("login.ejs", {
        errorMessage: req.flash("error")[0] || expiredMessage
    });
});


router.post("/login", loginLimiter, async (req, res) => {
  try {
    const username = text(req.body.username, 150);
    const password = typeof req.body.password === "string" ? req.body.password : "";

    // ================================================ For Register ==========================================================
    // const saltRounds = 10;
    // bcrypt.hash(password, saltRounds, async (err, hash) => {
    //   await db.query("INSERT INTO users (username, password, role) VALUES ($1, $2, $3)", [username, hash, "user"]);
    // })
    // console.log("Account has been created!")
    // res.redirect("/login");
    // ===================================================== END ==============================================================

    // ================================================== For Login ===========================================================
    const result = await db.query(
          "SELECT id, username, password, role FROM users WHERE username = $1",
          [username]
        );

    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      req.flash("error", "Username atau password salah.");
      return res.redirect("/login");
    }
    
    req.session.regenerate((sessionError) => {
      if (sessionError) {
        console.error("Gagal membuat session baru:", sessionError);
        return res.status(500).send("Gagal membuat session login.");
      }

      const loginTimestamp = Date.now();

      req.session.userId = user.id;
      req.session.username = user.username;
      req.session.role = user.role || "user";

      req.session.loginAt = loginTimestamp;
      req.session.lastActivityAt = loginTimestamp;

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Gagal menyimpan session login:", saveError);
          return res.status(500).send("Gagal menyimpan session login.");
        }

        return res.redirect("/");
      });
    });
    // ===================================================== END ==============================================================
  } catch (err) {
    console.error("POST /login error:", err);
    res.status(500).send("Terjadi kesalahan saat login.");
  }
});


router.post("/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).send("Gagal logout.");
    res.clearCookie("connect.sid");
    res.redirect("/login");
  });
});

export default router;

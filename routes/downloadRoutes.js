import express from "express";
import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";
import * as archiver from "archiver";

import {
    STORAGE_ROOT,
    checkAuth,
    text,
    safeOriginalName,
    getIntegration
} from "./shared.js";

const router = express.Router();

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

export default router;

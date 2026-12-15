import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";

import {
    getUploadConfig,
    UPLOAD_MESSAGES,
    getUploadMessage
} from "../config/uploadConfig.js";

import {
    STORAGE_ROOT
} from "../config/storage.js";

function respondSessionEnded(req, res) {
  // Request fetch/AJAX tidak bisa memproses redirect ke halaman HTML login,
  // sehingga dijawab JSON agar pesan sesi berakhir tampil dengan benar.
  if (req.get("X-Requested-With") === "XMLHttpRequest") {
    return res.status(401).json({
      success: false,
      message: "Sesi Anda telah berakhir. Silakan login kembali.",
      redirectUrl: "/login?expired=1"
    });
  }

  return res.redirect("/login");
}

function checkAuth(req, res, next) {
  if (req.session?.userId) return next();
  return respondSessionEnded(req, res);
}

function checkAdmin(req, res, next) {
    if (!req.session?.userId) {
        return respondSessionEnded(req, res);
    }

    if (req.session.role !== "admin") {
        req.flash(
            "error",
            "Anda tidak memiliki akses untuk melakukan tindakan ini."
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

        if (file.size === 0) {
            throw new Error(
                getUploadMessage("emptyFile")
            );
        }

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

async function insertDocument(
    client,
    integrationId,
    metadata,
    documentName,
    workflowDocumentId
) {
    await client.query(
        `
        INSERT INTO uploaded_documents (
            upload_document_id,
            workflow_document_id,
            document_name,
            original_filename,
            stored_filename,
            mime_type,
            file_size
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        `,
        [
            integrationId,
            workflowDocumentId,
            text(documentName, 255),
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



export {
    STORAGE_ROOT,
    checkAuth,
    checkAdmin,
    isAlreadyLoggedIn,
    text,
    safeOriginalName,
    displayNameFromFile,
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
};
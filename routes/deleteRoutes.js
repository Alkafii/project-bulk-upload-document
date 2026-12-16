import express from "express";
import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";

import { getWIBTimestamp } from "../utils/dateTime.js";

import {
    getSafeStoragePath,
    removeStoragePath,
    restoreQuarantinedPaths
} from "../services/storageService.js";

import {
    checkAuth
} from "./shared.js";

const router = express.Router();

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

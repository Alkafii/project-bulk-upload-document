import express from "express";
import db from "../config/database.js";
import { getWIBTimestamp } from "../utils/dateTime.js";

import {
    checkAdmin,
    flashError
} from "./shared.js";

const router = express.Router();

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

        // Normalisasi mime_types agar selalu berbentuk array.
        // PostgreSQL mengembalikan array, sedangkan SQLite menyimpan JSON string.
        const allowedExtensions = extensionsResult.rows.map(item => {
            const mimeTypes = typeof item.mime_types === "string"
                ? JSON.parse(item.mime_types)
                : item.mime_types;

            if (!Array.isArray(mimeTypes)) {
                throw new Error(
                    `Format MIME types tidak valid untuk ekstensi ${item.extension}.`
                );
            }

            return {
                ...item,
                mime_types: mimeTypes
            };
        });

        return res.render("upload_config.ejs", {
            settings,
            allowedExtensions,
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
            SET max_file_mb = $1,
                max_files = $2,
                max_total_mb = $3,
                updated_at = $4
            WHERE id = 1
            RETURNING id`,
            [
                maxFileMB,
                maxFiles,
                maxTotalMB,
                getWIBTimestamp()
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

export default router;
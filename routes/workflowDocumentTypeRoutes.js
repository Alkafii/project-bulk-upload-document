import express from "express";
import db from "../config/database.js";
import { getWIBTimestamp } from "../utils/dateTime.js";

import {
    checkAdmin,
    text,
    flashError
} from "./shared.js";

const router = express.Router();

const PAGE_URL = "/workflow_document_types";


/**
 * GET
 * Menampilkan seluruh jenis dokumen dan daftar tahapan.
 */
router.get(PAGE_URL, checkAdmin, async (req, res) => {
    try {
        const [documentsResult, stagesResult] = await Promise.all([
            db.query(`
                SELECT
                    wdt.id,
                    wdt.stage_id,
                    wdt.document_name,
                    wdt.is_required,
                    wdt.is_active,
                    wdt.created_at,
                    wdt.updated_at,
                    ws.name AS stage_name,
                    ws.stage_order,
                    ws.is_active AS stage_is_active

                FROM workflow_document_types wdt

                INNER JOIN workflow_stages ws
                    ON ws.id = wdt.stage_id

                ORDER BY
                    ws.stage_order ASC,
                    wdt.document_name ASC
            `),

            db.query(`
                SELECT
                    id,
                    name,
                    stage_order,
                    is_active

                FROM workflow_stages

                ORDER BY stage_order ASC
            `)
        ]);

        return res.render("workflow_document_types.ejs", {
            documents: documentsResult.rows,
            stages: stagesResult.rows,

            successMessage: req.flash("success")[0] || "",
            errorMessage: req.flash("error")[0] || "",
            warningMessage: req.flash("warning")[0] || "",
            infoMessage: req.flash("info")[0] || ""
        });

    } catch (err) {
        console.error(
            "GET /workflow_document_types error:",
            err
        );

        req.flash(
            "error",
            "Gagal mengambil data jenis dokumen."
        );

        return res.redirect("/");
    }
});


/**
 * POST
 * Menambahkan jenis dokumen baru.
 */
router.post(PAGE_URL, checkAdmin, async (req, res) => {
    let client;

    try {
        const documentName = text(
            req.body.documentName,
            255
        );

        const stageId = Number(req.body.stageId);

        const isRequired = req.body.isRequired === "on";

        if (!documentName) {
            return flashError(
                req,
                res,
                "Nama jenis dokumen wajib diisi.",
                PAGE_URL
            );
        }

        if (
            !Number.isSafeInteger(stageId) ||
            stageId <= 0
        ) {
            return flashError(
                req,
                res,
                "Tahapan workflow tidak valid.",
                PAGE_URL
            );
        }

        client = await db.connect();

        await client.query("BEGIN");

        // Lock tahapan untuk menghindari penambahan
        // jenis dokumen secara bersamaan pada tahapan yang sama.
        const stageResult = await client.query(
            `
            SELECT id
            FROM workflow_stages
            WHERE id = $1
            FOR UPDATE
            `,
            [stageId]
        );

        if (stageResult.rows.length === 0) {
            throw new Error(
                "Tahapan workflow tidak ditemukan."
            );
        }

        // Cek nama dokumen duplikat pada tahapan yang sama.
        const duplicateResult = await client.query(
            `
            SELECT id
            FROM workflow_document_types
            WHERE stage_id = $1
              AND LOWER(document_name) = LOWER($2)
            `,
            [
                stageId,
                documentName
            ]
        );

        if (duplicateResult.rows.length > 0) {
            throw new Error(
                "Nama jenis dokumen sudah digunakan pada tahapan tersebut."
            );
        }

        const timestamp = getWIBTimestamp();

        await client.query(
            `
            INSERT INTO workflow_document_types (
                stage_id,
                document_name,
                is_required,
                is_active,
                created_at,
                updated_at
            )
            VALUES ($1, $2, $3, TRUE, $4, $4)
            `,
            [
                stageId,
                documentName,
                isRequired,
                timestamp
            ]
        );

        await client.query("COMMIT");

        req.flash(
            "success",
            "Jenis dokumen berhasil ditambahkan."
        );

        return res.redirect(PAGE_URL);

    } catch (err) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error(
            "POST /workflow_document_types error:",
            err
        );

        return flashError(
            req,
            res,
            err.message || "Gagal menambahkan jenis dokumen.",
            PAGE_URL
        );

    } finally {
        client?.release();
    }
});


/**
 * POST
 * Mengubah nama, tahapan, dan status wajib/opsional.
 */
router.post(
    `${PAGE_URL}/:id/update`,
    checkAdmin,
    async (req, res) => {
        let client;

        try {
            const id = Number(req.params.id);

            const documentName = text(
                req.body.documentName,
                255
            );

            const stageId = Number(req.body.stageId);

            const isRequired = req.body.isRequired === "on";

            if (
                !Number.isSafeInteger(id) ||
                id <= 0 ||
                !documentName
            ) {
                return flashError(
                    req,
                    res,
                    "Data jenis dokumen tidak valid.",
                    PAGE_URL
                );
            }

            if (
                !Number.isSafeInteger(stageId) ||
                stageId <= 0
            ) {
                return flashError(
                    req,
                    res,
                    "Tahapan workflow tidak valid.",
                    PAGE_URL
                );
            }

            client = await db.connect();

            await client.query("BEGIN");

            const documentResult = await client.query(
                `
                SELECT id
                FROM workflow_document_types
                WHERE id = $1
                FOR UPDATE
                `,
                [id]
            );

            if (documentResult.rows.length === 0) {
                throw new Error(
                    "Jenis dokumen tidak ditemukan."
                );
            }

            // Pastikan tahapan tujuan tersedia.
            const stageResult = await client.query(
                `
                SELECT id
                FROM workflow_stages
                WHERE id = $1
                FOR UPDATE
                `,
                [stageId]
            );

            if (stageResult.rows.length === 0) {
                throw new Error(
                    "Tahapan workflow tidak ditemukan."
                );
            }

            // Nama dokumen tidak boleh duplikat
            // pada tahapan yang sama.
            const duplicateResult = await client.query(
                `
                SELECT id
                FROM workflow_document_types
                WHERE stage_id = $1
                  AND LOWER(document_name) = LOWER($2)
                  AND id <> $3
                `,
                [
                    stageId,
                    documentName,
                    id
                ]
            );

            if (duplicateResult.rows.length > 0) {
                throw new Error(
                    "Nama jenis dokumen sudah digunakan pada tahapan tersebut."
                );
            }

            await client.query(
                `
                UPDATE workflow_document_types
                SET
                    stage_id = $1,
                    document_name = $2,
                    is_required = $3,
                    updated_at = $4

                WHERE id = $5
                `,
                [
                    stageId,
                    documentName,
                    isRequired,
                    getWIBTimestamp(),
                    id
                ]
            );

            await client.query("COMMIT");

            req.flash(
                "success",
                "Jenis dokumen berhasil diperbarui."
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error(
                "POST /workflow_document_types/:id/update error:",
                err
            );

            return flashError(
                req,
                res,
                err.message || "Gagal memperbarui jenis dokumen.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);


/**
 * POST
 * Mengaktifkan atau menonaktifkan jenis dokumen.
 *
 * Tidak menghapus data secara permanen.
 */
router.post(
    `${PAGE_URL}/:id/toggle`,
    checkAdmin,
    async (req, res) => {
        let client;

        try {
            const id = Number(req.params.id);

            if (
                !Number.isSafeInteger(id) ||
                id <= 0
            ) {
                return flashError(
                    req,
                    res,
                    "ID jenis dokumen tidak valid.",
                    PAGE_URL
                );
            }

            client = await db.connect();

            await client.query("BEGIN");

            const result = await client.query(
                `
                SELECT
                    id,
                    document_name,
                    is_active

                FROM workflow_document_types

                WHERE id = $1

                FOR UPDATE
                `,
                [id]
            );

            const document = result.rows[0];

            if (!document) {
                throw new Error(
                    "Jenis dokumen tidak ditemukan."
                );
            }

            const newStatus = !document.is_active;

            await client.query(
                `
                UPDATE workflow_document_types

                SET
                    is_active = $1,
                    updated_at = $2

                WHERE id = $3
                `,
                [
                    newStatus,
                    getWIBTimestamp(),
                    id
                ]
            );

            await client.query("COMMIT");

            req.flash(
                "success",
                newStatus
                    ? "Jenis dokumen berhasil diaktifkan."
                    : "Jenis dokumen berhasil dinonaktifkan."
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error(
                "POST /workflow_document_types/:id/toggle error:",
                err
            );

            return flashError(
                req,
                res,
                err.message || "Gagal mengubah status jenis dokumen.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);


router.post(`${PAGE_URL}/:id/delete`, checkAdmin, async (req, res) => {
        let client;

        try {
            const id = Number(req.params.id);

            if (
                !Number.isSafeInteger(id) ||
                id <= 0
            ) {
                return flashError(
                    req,
                    res,
                    "ID jenis dokumen tidak valid.",
                    PAGE_URL
                );
            }

            client = await db.connect();

            await client.query("BEGIN");

            /*
             * Lock master document type.
             * Mencegah perubahan atau penggunaan baru
             * selama proses pemeriksaan penghapusan.
             */
            const documentResult = await client.query(
                `
                SELECT
                    id,
                    document_name

                FROM workflow_document_types

                WHERE id = $1

                FOR UPDATE
                `,
                [id]
            );

            const document = documentResult.rows[0];

            if (!document) {
                throw new Error(
                    "Jenis dokumen tidak ditemukan."
                );
            }

            /*
             * Periksa apakah document type pernah digunakan
             * sebagai referensi snapshot integrasi.
             */
            const usageResult = await client.query(
                `
                SELECT COUNT(*)::int AS total

                FROM integration_workflow_documents

                WHERE workflow_document_type_id = $1
                `,
                [id]
            );

            const usageCount = usageResult.rows[0].total;

            if (usageCount > 0) {
                throw new Error(
                    `Jenis dokumen "${document.document_name}" tidak dapat dihapus karena sudah digunakan oleh ${usageCount} konfigurasi integrasi. Gunakan Deactivate jika tidak ingin menggunakannya lagi.`
                );
            }

            /*
             * Aman dihapus karena belum digunakan
             * oleh snapshot integrasi.
             */
            await client.query(
                `
                DELETE FROM workflow_document_types

                WHERE id = $1
                `,
                [id]
            );

            await client.query("COMMIT");

            req.flash(
                "success",
                `Jenis dokumen "${document.document_name}" berhasil dihapus.`
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error(
                "POST /workflow_document_types/:id/delete error:",
                err
            );

            return flashError(
                req,
                res,
                err.message || "Gagal menghapus jenis dokumen.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);


export default router;
import express from "express";
import db from "../config/database.js";
import { getWIBTimestamp } from "../utils/dateTime.js";

import {
    checkAdmin,
    text,
    flashError
} from "./shared.js";

const router = express.Router();

const PAGE_URL = "/workflow_stages";

/**
 * Mengatur ulang stage_order agar selalu berurutan.
 *
 * Seluruh nilai stage_order dipindahkan sementara
 * ke angka yang lebih besar untuk menghindari benturan
 * dengan UNIQUE constraint.
 */
async function reorderStages(client, orderedIds) {
    if (orderedIds.length === 0) {
        return;
    }

    const currentResult = await client.query(
        `SELECT id, stage_order
         FROM workflow_stages
         ORDER BY stage_order ASC
         FOR UPDATE`
    );

    const currentIds = currentResult.rows.map(
        item => Number(item.id)
    );

    const requestedIds = orderedIds.map(Number);

    if (
        currentIds.length !== requestedIds.length ||
        !currentIds.every(id => requestedIds.includes(id))
    ) {
        throw new Error(
            "Daftar tahapan berubah. Silakan muat ulang halaman."
        );
    }

    const maxOrder = Math.max(
        ...currentResult.rows.map(item => Number(item.stage_order))
    );

    const offset = maxOrder + currentIds.length + 10;

    await client.query(
        `UPDATE workflow_stages
         SET stage_order = stage_order + $1`,
        [offset]
    );

    const timestamp = getWIBTimestamp();

    for (let index = 0; index < requestedIds.length; index++) {
        await client.query(
            `UPDATE workflow_stages
             SET stage_order = $1,
                 updated_at = $2
             WHERE id = $3`,
            [
                index + 1,
                timestamp,
                requestedIds[index]
            ]
        );
    }
}


/**
 * GET: Menampilkan seluruh tahapan workflow.
 */
router.get(PAGE_URL, checkAdmin, async (req, res) => {
    try {
        const result = await db.query(
            `
            SELECT
                ws.id,
                ws.name,
                ws.stage_order,
                ws.is_active,
                ws.created_at,
                ws.updated_at,

                COUNT(wdt.id)::int AS document_type_count

            FROM workflow_stages ws

            LEFT JOIN workflow_document_types wdt
                ON wdt.stage_id = ws.id
                AND wdt.is_active = TRUE

            GROUP BY
                ws.id,
                ws.name,
                ws.stage_order,
                ws.is_active,
                ws.created_at,
                ws.updated_at

            ORDER BY ws.stage_order ASC
            `
        );

        return res.render("workflow_stages.ejs", {
            stages: result.rows,

            successMessage: req.flash("success")[0] || "",
            errorMessage: req.flash("error")[0] || "",
            warningMessage: req.flash("warning")[0] || "",
            infoMessage: req.flash("info")[0] || ""
        });

    } catch (err) {
        console.error("GET /workflow_stages error:", err);

        req.flash(
            "error",
            "Gagal mengambil data tahapan workflow."
        );

        return res.redirect("/");
    }
});


/**
 * POST: Menambahkan tahapan baru.
 */
router.post(PAGE_URL, checkAdmin, async (req, res) => {
    let client;

    try {
        const name = text(req.body.name, 150);
        const stageOrder = Number(req.body.stageOrder);

        if (!name) {
            return flashError(
                req,
                res,
                "Nama tahapan wajib diisi.",
                PAGE_URL
            );
        }

        if (
            !Number.isSafeInteger(stageOrder) ||
            stageOrder <= 0
        ) {
            return flashError(
                req,
                res,
                "Urutan tahapan harus berupa angka bulat lebih dari 0.",
                PAGE_URL
            );
        }

        client = await db.connect();
        await client.query("BEGIN");

        const duplicateCheck = await client.query(
            `SELECT id
             FROM workflow_stages
             WHERE LOWER(name) = LOWER($1)`,
            [name]
        );

        if (duplicateCheck.rows.length > 0) {
            throw new Error("Nama tahapan tersebut sudah digunakan.");
        }

        const currentResult = await client.query(
            `SELECT id, stage_order
             FROM workflow_stages
             ORDER BY stage_order ASC
             FOR UPDATE`
        );

        const currentIds = currentResult.rows.map(
            item => Number(item.id)
        );

        if (stageOrder > currentIds.length + 1) {
            throw new Error(
                `Urutan tahapan maksimal adalah ${currentIds.length + 1}.`
            );
        }

        const maxOrder = currentResult.rows.length > 0
            ? Math.max(
                ...currentResult.rows.map(
                    item => Number(item.stage_order)
                )
            )
            : 0;

        const insertResult = await client.query(
            `INSERT INTO workflow_stages (
                name,
                stage_order,
                is_active,
                created_at,
                updated_at
            )
            VALUES ($1, $2, TRUE, $3, $3)
            RETURNING id`,
            [
                name,
                maxOrder + 1,
                getWIBTimestamp()
            ]
        );

        const newStageId = Number(insertResult.rows[0].id);

        currentIds.splice(
            stageOrder - 1,
            0,
            newStageId
        );

        await reorderStages(client, currentIds);

        await client.query("COMMIT");

        req.flash(
            "success",
            "Tahapan workflow berhasil ditambahkan."
        );

        return res.redirect(PAGE_URL);

    } catch (err) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("POST /workflow_stages error:", err);

        return flashError(
            req,
            res,
            err.message || "Gagal menambahkan tahapan workflow.",
            PAGE_URL
        );

    } finally {
        client?.release();
    }
});


/**
 * POST: Mengubah nama dan urutan tahapan.
 */
router.post(
    `${PAGE_URL}/:id/update`,
    checkAdmin,
    async (req, res) => {
        let client;

        try {
            const id = Number(req.params.id);
            const name = text(req.body.name, 150);
            const stageOrder = Number(req.body.stageOrder);

            if (
                !Number.isSafeInteger(id) ||
                id <= 0 ||
                !name
            ) {
                return flashError(
                    req,
                    res,
                    "Data tahapan tidak valid.",
                    PAGE_URL
                );
            }

            if (
                !Number.isSafeInteger(stageOrder) ||
                stageOrder <= 0
            ) {
                return flashError(
                    req,
                    res,
                    "Urutan tahapan tidak valid.",
                    PAGE_URL
                );
            }

            client = await db.connect();
            await client.query("BEGIN");

            const currentResult = await client.query(
                `SELECT id, stage_order
                 FROM workflow_stages
                 ORDER BY stage_order ASC
                 FOR UPDATE`
            );

            const currentIds = currentResult.rows.map(
                item => Number(item.id)
            );

            if (!currentIds.includes(id)) {
                throw new Error("Tahapan workflow tidak ditemukan.");
            }

            if (stageOrder > currentIds.length) {
                throw new Error(
                    `Urutan tahapan maksimal adalah ${currentIds.length}.`
                );
            }

            const duplicateCheck = await client.query(
                `SELECT id
                 FROM workflow_stages
                 WHERE LOWER(name) = LOWER($1)
                   AND id <> $2`,
                [name, id]
            );

            if (duplicateCheck.rows.length > 0) {
                throw new Error(
                    "Nama tahapan tersebut sudah digunakan."
                );
            }

            await client.query(
                `UPDATE workflow_stages
                 SET name = $1,
                     updated_at = $2
                 WHERE id = $3`,
                [
                    name,
                    getWIBTimestamp(),
                    id
                ]
            );

            const reorderedIds = currentIds.filter(
                stageId => stageId !== id
            );

            reorderedIds.splice(
                stageOrder - 1,
                0,
                id
            );

            await reorderStages(client, reorderedIds);

            await client.query("COMMIT");

            req.flash(
                "success",
                "Tahapan workflow berhasil diperbarui."
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error(
                "POST /workflow_stages/:id/update error:",
                err
            );

            return flashError(
                req,
                res,
                err.message || "Gagal memperbarui tahapan workflow.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);


/**
 * POST: Mengaktifkan atau menonaktifkan tahapan.
 */
router.post(
    `${PAGE_URL}/:id/toggle`,
    checkAdmin,
    async (req, res) => {
        try {
            const id = Number(req.params.id);

            if (
                !Number.isSafeInteger(id) ||
                id <= 0
            ) {
                return flashError(
                    req,
                    res,
                    "ID tahapan tidak valid.",
                    PAGE_URL
                );
            }

            const result = await db.query(
                `SELECT id, name, is_active
                 FROM workflow_stages
                 WHERE id = $1`,
                [id]
            );

            const stage = result.rows[0];

            if (!stage) {
                return flashError(
                    req,
                    res,
                    "Tahapan workflow tidak ditemukan.",
                    PAGE_URL
                );
            }

            if (stage.is_active) {
                const activeCountResult = await client.query(
                    `
                    SELECT COUNT(*)::int AS total
                    FROM workflow_stages
                    WHERE is_active = TRUE
                    `
                );

                if (activeCountResult.rows[0].total <= 1) {
                    throw new Error(
                        "Tahapan aktif terakhir tidak dapat dihapus. Aktifkan tahapan lain terlebih dahulu."
                    );
                }
            }

            if (stage.is_active) {
                const activeResult = await db.query(
                    `SELECT COUNT(*)::int AS total
                     FROM workflow_stages
                     WHERE is_active = TRUE`
                );

                if (activeResult.rows[0].total <= 1) {
                    return flashError(
                        req,
                        res,
                        "Minimal harus ada satu tahapan workflow yang aktif.",
                        PAGE_URL
                    );
                }
            }

            await db.query(
                `UPDATE workflow_stages
                 SET is_active = $1,
                     updated_at = $2
                 WHERE id = $3`,
                [
                    !stage.is_active,
                    getWIBTimestamp(),
                    id
                ]
            );

            req.flash(
                "success",
                stage.is_active
                    ? "Tahapan berhasil dinonaktifkan."
                    : "Tahapan berhasil diaktifkan."
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            console.error(
                "POST /workflow_stages/:id/toggle error:",
                err
            );

            return flashError(
                req,
                res,
                "Gagal mengubah status tahapan workflow.",
                PAGE_URL
            );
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
                    "ID tahapan workflow tidak valid.",
                    PAGE_URL
                );
            }

            client = await db.connect();

            await client.query("BEGIN");

            const stageResult = await client.query(
                `
                SELECT
                    id,
                    name,
                    stage_order,
                    is_active

                FROM workflow_stages

                WHERE id = $1

                FOR UPDATE
                `,
                [id]
            );

            const stage = stageResult.rows[0];

            if (!stage) {
                throw new Error(
                    "Tahapan workflow tidak ditemukan."
                );
            }

            if (stage.is_active) {
                const activeCountResult = await client.query(
                    `
                    SELECT COUNT(*)::int AS total
                    FROM workflow_stages
                    WHERE is_active = TRUE
                    `
                );

                if (activeCountResult.rows[0].total <= 1) {
                    throw new Error(
                        "Tahapan aktif terakhir tidak dapat dihapus. Aktifkan tahapan lain terlebih dahulu."
                    );
                }
            }

            const documentResult = await client.query(
                `
                SELECT COUNT(*)::int AS total

                FROM workflow_document_types

                WHERE stage_id = $1
                `,
                [id]
            );

            const documentCount =
                documentResult.rows[0].total;

            if (documentCount > 0) {
                throw new Error(
                    `Tahapan "${stage.name}" tidak dapat dihapus karena masih memiliki ${documentCount} jenis dokumen. Hapus terlebih dahulu jenis dokumen yang belum pernah digunakan.`
                );
            }

            const usageResult = await client.query(
                `
                SELECT COUNT(*)::int AS total

                FROM integration_workflow_stages

                WHERE workflow_stage_id = $1
                `,
                [id]
            );

            const usageCount = usageResult.rows[0].total;

            if (usageCount > 0) {
                throw new Error(
                    `Tahapan "${stage.name}" tidak dapat dihapus karena sudah digunakan oleh ${usageCount} konfigurasi integrasi. Gunakan Deactivate jika tidak ingin menggunakannya lagi.`
                );
            }

            const remainingResult = await client.query(
                `
                SELECT id

                FROM workflow_stages

                WHERE id <> $1

                ORDER BY stage_order ASC

                FOR UPDATE
                `,
                [id]
            );

            const remainingIds = remainingResult.rows.map(
                item => Number(item.id)
            );

            await client.query(
                `
                DELETE FROM workflow_stages

                WHERE id = $1
                `,
                [id]
            );

            await reorderStages(
                client,
                remainingIds
            );

            await client.query("COMMIT");

            req.flash(
                "success",
                `Tahapan "${stage.name}" berhasil dihapus.`
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error(
                "POST /workflow_stages/:id/delete error:",
                err
            );

            return flashError(
                req,
                res,
                err.message || "Gagal menghapus tahapan workflow.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);


export default router;
import express from "express";
import db from "../config/database.js";
import { getWIBTimestamp } from "../utils/dateTime.js";

import {
    checkAdmin,
    escapeHTML,
    flashError
} from "./shared.js";

const router = express.Router();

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
                updated_at = $2
            WHERE id = $3`,
            [
                apiName,
                getWIBTimestamp(),
                id
            ]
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

export default router;
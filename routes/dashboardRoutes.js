import express from "express";
import db from "../config/database.js";

import {
    checkAuth,
    escapeHTML
} from "./shared.js";

const router = express.Router();

router.get("/", checkAuth, async (req, res) => {
    try {
        const dataDB = (await db.query("SELECT id, api_name FROM api_name ORDER BY id ASC;")).rows;

        let rowsData = "";
        if (dataDB.length > 0) {
            for (let i = 0; i < dataDB.length; i++) {
                rowsData += `<option value="${dataDB[i].api_name}">${dataDB[i].api_name}</option>`;
            }
        }

        const dataUserDb = (await db.query("SELECT username FROM users ORDER BY id ASC;")).rows;

        let rowsUserData = "";
        if (dataUserDb.length > 0) {
            for (let i = 0; i < dataUserDb.length; i++) {
                rowsUserData += `<option value="${dataUserDb[i].username}">${dataUserDb[i].username}</option>`;
            }
        }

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

                tableRows += `<tr data-search="${escapeHTML(searchableValues.join(" "))}" data-api="${escapeHTML(item.api_name)}" >
                                <td class="pl-4 align-middle" style="width: 110px;">
                                    <div class="d-flex align-items-center">
                                        <input
                                            class="form-check-input check m-0"
                                            type="checkbox"
                                            id="check_${item.id}"
                                            value="${item.id}"
                                            data-name="${escapeHTML(item.name)}"
                                            style="position: static; flex-shrink: 0;"
                                        >
                                        <span class="text-muted ml-3 font-weight-bold">
                                            ${i + 1}
                                        </span>
                                    </div>
                                </td>

                                <td class="align-middle font-weight-bold">
                                    ${escapeHTML(item.name)}
                                </td>

                                <td class="align-middle">
                                    <div>${escapeHTML(item.api_name)}</div>
                                    <small class="text-muted">${escapeHTML(item.va_type || "")}</small>
                                </td>

                                ${
                                    isAdmin
                                        ? `
                                            <td class="align-middle">
                                                <span class="badge badge-light border px-2 py-1">
                                                    ${escapeHTML(createdBy)}
                                                </span>
                                            </td>
                                            `
                                        : ""
                                }

                                <td class="align-middle">${escapeHTML(createdAt)}</td>

                                <td class="align-middle">${escapeHTML(updatedAt)}</td>

                                <td class="text-center align-middle">
                                    <span class="badge badge-primary px-2 py-1">
                                        ${(() => {
                                            const count = Number(item.uploaded_count || 0);

                                            return `${count} ${
                                                count <= 1 ? "Document" : "Documents"
                                            }`;
                                        })()}
                                    </span>
                                </td>

                                <td class="text-center align-middle">
                                    ${sizeMB} MB
                                </td>

                                <td class="text-nowrap text-center align-middle pr-4">
                                    <a
                                        href="/read_data?id=${encodeURIComponent(item.id)}"
                                        class="btn btn-sm btn-outline-primary"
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
            rowsData,
            rowsUserData,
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

export default router;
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

            tableRows = `
                <tr class="empty-table-row">
                    <td colspan="${columnCount}">
                        <div class="table-empty-state">
                            <div class="empty-state-icon">▤</div>
                            <div class="empty-state-title">
                                No integration records yet
                            </div>
                            <p>
                                Upload your first integration document
                                to get started.
                            </p>
                            <a href="/upload" class="btn btn-primary btn-sm">
                                Upload Documents
                            </a>
                        </div>
                    </td>
                </tr>
            `;
        } else {
            for (let i = 0; i < integrations.length; i++) {
                const item = integrations[i];

                const sizeMB = (
                    Number(item.total_file_size || 0) /
                    (1024 * 1024)
                ).toFixed(2);

                let createdAt = "-";
                let updatedAt = "-";

                if (item.created_at) {
                    createdAt = new Date(item.created_at).toLocaleString(
                        "id-ID",
                        { timeZone: "Asia/Jakarta" }
                    );
                }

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

                const uploadedCount = Number(item.uploaded_count || 0);

                const [createdDate, createdTime] = createdAt.split(", ");
                const [updatedDate, updatedTime] = updatedAt.split(", ");

                tableRows += `
                    <tr
                        class="integration-data-row"
                        data-search="${escapeHTML(searchableValues.join(" "))}"
                        data-api="${escapeHTML(item.api_name)}"
                    >
                        <td class="column-number">
                            <div class="table-row-number">
                                <input
                                    class="form-check-input check"
                                    type="checkbox"
                                    id="check_${item.id}"
                                    value="${item.id}"
                                    data-name="${escapeHTML(item.name)}"
                                >
                                <span class="row-index" style="display: block; text-align: center; width: 100%;">
                                    ${i + 1}
                                </span>
                            </div>
                        </td>

                        <td class="partner-cell">
                            <div class="partner-name">
                                ${escapeHTML(item.name)}
                            </div>
                            <small class="partner-caption">
                                Integration partner
                            </small>
                        </td>

                        <td>
                            <div class="api-name">
                                ${escapeHTML(item.api_name)}
                            </div>
                            ${
                                item.va_type
                                    ? `<small class="api-type">
                                        ${escapeHTML(item.va_type)}
                                    </small>`
                                    : ""
                            }
                        </td>

                        ${
                            isAdmin
                                ? `
                                    <td>
                                        <span class="creator-label">
                                            <span class="creator-avatar">
                                                ${escapeHTML(createdBy.charAt(0).toUpperCase())}
                                            </span>
                                            <span>${escapeHTML(createdBy)}</span>
                                        </span>
                                    </td>
                                `
                                : ""
                        }

                        <td>
                            <div class="table-date">
                                ${escapeHTML(createdDate || "-")}
                            </div>
                            ${
                                createdTime
                                    ? `<small class="table-time">
                                        ${escapeHTML(createdTime)}
                                    </small>`
                                    : ""
                            }
                        </td>

                        <td>
                            <div class="table-date">
                                ${escapeHTML(updatedDate || "-")}
                            </div>
                            ${
                                updatedTime
                                    ? `<small class="table-time">
                                        ${escapeHTML(updatedTime)}
                                    </small>`
                                    : ""
                            }
                        </td>

                        <td class="text-center">
                            <span class="document-count">
                                ${uploadedCount}
                                <span>
                                    ${uploadedCount === 1 ? "file" : "files"}
                                </span>
                            </span>
                        </td>

                        <td class="size-cell">
                            <span class="file-size">
                                ${sizeMB} MB
                            </span>
                        </td>

                        <td class="text-center">
                            <a
                                href="/read_data?id=${encodeURIComponent(item.id)}"
                                class="table-view-btn"
                                aria-label="View documents for ${escapeHTML(item.name)}"
                            >
                                View
                                <span aria-hidden="true">→</span>
                            </a>
                        </td>
                    </tr>
                `;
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
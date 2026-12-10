import express from "express";
import db from "../config/database.js";
import { formatWIBDateTime } from "../utils/dateTime.js";

import {
    checkAuth,
    escapeHTML
} from "./shared.js";

import {
    getIntegrationWorkflowProgress
} from "../services/workflowService.js";

const router = express.Router();

router.get("/", checkAuth, async (req, res) => {
    try {
        const dataDB = (
            await db.query(
                "SELECT id, api_name FROM api_name ORDER BY id ASC;"
            )
        ).rows;

        let rowsData = "";

        for (const item of dataDB) {
            rowsData += `
                <option value="${escapeHTML(item.api_name)}">
                    ${escapeHTML(item.api_name)}
                </option>
            `;
        }

        const dataUserDb = (
            await db.query(
                "SELECT username FROM users ORDER BY id ASC;"
            )
        ).rows;

        let rowsUserData = "";

        for (const item of dataUserDb) {
            rowsUserData += `
                <option value="${escapeHTML(item.username)}">
                    ${escapeHTML(item.username)}
                </option>
            `;
        }

        const isAdmin = req.session.role === "admin";

        // Ambil data integrasi dan jumlah dokumen.
        const result = await db.query(
            `
            SELECT
                i.*,
                u.username AS created_by,
                COUNT(d.id)::int AS uploaded_count

            FROM upload_document i

            LEFT JOIN users u
                ON u.id = i.user_id

            LEFT JOIN uploaded_documents d
                ON d.upload_document_id = i.id

            WHERE ($1 = 'admin' OR i.user_id = $2)

            GROUP BY
                i.id,
                u.username

            ORDER BY i.id DESC
            `,
            [
                req.session.role,
                req.session.userId
            ]
        );

        const integrations = result.rows;

        /*
         * Ambil workflow progress berdasarkan snapshot masing-masing
         * integrasi. Integrasi tanpa snapshot akan berstatus LEGACY.
         */
        const workflowResults = await Promise.all(
            integrations.map(async (item) => {
                const progress = await getIntegrationWorkflowProgress(
                    item.id
                );

                return {
                    integrationId: String(item.id),
                    progress
                };
            })
        );

        const workflowMap = new Map(
            workflowResults.map(item => [
                item.integrationId,
                item.progress
            ])
        );

        let tableRows = "";

        if (integrations.length === 0) {
            const columnCount = isAdmin ? 11 : 10;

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

                            <a
                                href="/upload"
                                class="btn btn-primary btn-sm"
                            >
                                Upload Documents
                            </a>
                        </div>
                    </td>
                </tr>
            `;
        } else {
            for (let i = 0; i < integrations.length; i++) {
                const item = integrations[i];

                const workflowProgress = workflowMap.get(
                    String(item.id)
                );

                const uploadedCount = Number(
                    item.uploaded_count || 0
                );

                const createdAt = formatWIBDateTime(
                    item.created_at
                );

                const updatedAt = formatWIBDateTime(
                    item.updated_at
                );

                const createdBy = item.created_by || "Unknown";

                const [createdDate, createdTime] =
                    createdAt.split(", ");

                const [updatedDate, updatedTime] =
                    updatedAt.split(", ");

                // Tentukan tahapan dan status workflow.
                let currentStage = "Legacy";
                let workflowStatus = "LEGACY";
                let workflowStatusLabel = "No Workflow";
                let workflowPercent = 0;
                let workflowProgressText = "Belum tersedia";

                if (workflowProgress) {
                    workflowPercent = Math.min(
                        100,
                        Math.max(
                            0,
                            Number(workflowProgress.overallPercent) || 0
                        )
                    );

                    if (workflowProgress.isCompleted) {
                        currentStage = "All Stages Completed";
                        workflowStatus = "COMPLETED";
                        workflowStatusLabel = "Completed";
                    } else if (workflowProgress.activeStage) {
                        currentStage = workflowProgress.activeStage.name;
                        workflowStatus = "IN_PROGRESS";
                        workflowStatusLabel = "In Progress";
                    }

                    workflowProgressText = `
                        ${workflowProgress.completedRequired}
                        /
                        ${workflowProgress.totalRequired}
                        required documents
                    `;
                }

                const searchableValues = [
                    item.name,
                    item.api_name,
                    item.va_type || "",
                    createdAt,
                    updatedAt,
                    currentStage,
                    workflowStatusLabel,
                    ...(isAdmin ? [createdBy] : [])
                ];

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

                                <span
                                    class="row-index"
                                    style="display: block; text-align: center; width: 100%;"
                                >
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
                                    ? `
                                        <small class="api-type">
                                            ${escapeHTML(item.va_type)}
                                        </small>
                                    `
                                    : ""
                            }
                        </td>

                        ${
                            isAdmin
                                ? `
                                    <td>
                                        <span class="creator-label">
                                            <span class="creator-avatar">
                                                ${escapeHTML(
                                                    createdBy.charAt(0).toUpperCase()
                                                )}
                                            </span>

                                            <span>
                                                ${escapeHTML(createdBy)}
                                            </span>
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
                                    ? `
                                        <small class="table-time">
                                            ${escapeHTML(createdTime)}
                                        </small>
                                    `
                                    : ""
                            }
                        </td>

                        <td>
                            <div class="table-date">
                                ${escapeHTML(updatedDate || "-")}
                            </div>

                            ${
                                updatedTime
                                    ? `
                                        <small class="table-time">
                                            ${escapeHTML(updatedTime)}
                                        </small>
                                    `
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

                        <td class="workflow-stage-cell">
                            <div class="dashboard-stage-name">
                                ${escapeHTML(currentStage)}
                            </div>

                            ${
                                workflowProgress
                                    ? `
                                        <small class="dashboard-stage-caption">
                                            ${
                                                workflowProgress.isCompleted
                                                    ? "Workflow finished"
                                                    : "Current active stage"
                                            }
                                        </small>
                                    `
                                    : `
                                        <small class="dashboard-stage-caption">
                                            Legacy integration
                                        </small>
                                    `
                            }
                        </td>

                        <td class="workflow-progress-cell">

                            ${
                                workflowProgress
                                    ? `
                                        <div class="dashboard-progress-info">
                                            <strong>
                                                ${workflowPercent}%
                                            </strong>

                                            <small>
                                                ${workflowProgressText}
                                            </small>
                                        </div>

                                        <div
                                            class="progress dashboard-progress-track"
                                            role="progressbar"
                                            aria-valuenow="${workflowPercent}"
                                            aria-valuemin="0"
                                            aria-valuemax="100"
                                        >
                                            <div
                                                class="progress-bar"
                                                style="width: ${workflowPercent}%"
                                            ></div>
                                        </div>
                                    `
                                    : `
                                        <span class="dashboard-legacy-progress">
                                            Not available
                                        </span>
                                    `
                            }

                        </td>

                        <td class="text-center">
                            <span class="dashboard-workflow-status ${workflowStatus.toLowerCase()}">
                                ${workflowStatusLabel}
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
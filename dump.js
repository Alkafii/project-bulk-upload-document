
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
            errorMessage: req.flash("error")[0] || ""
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


export default router;









import workflowDocumentTypeRoutes from "./workflowDocumentTypeRoutes.js";

router.use(workflowDocumentTypeRoutes);










<li>
    <a
        href="/workflow_document_types"
        class="sidebar-link <%= currentPath === '/workflow_document_types' ? 'active' : '' %>"
    >
        <span class="sidebar-link-icon">▤</span>
        <span class="sidebar-link-text">Manage Document Types</span>
    </a>
</li>









workflow_document_types.ejs


<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <title>Manage Document Types</title>

    <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/css/bootstrap.min.css"
    >

    <link rel="stylesheet" href="/style/style.css">
</head>

<body class="bg-light">

    <div
        class="d-flex w-100 upload-page workflow-stage-page"
        style="min-height: 100vh;"
    >

        <%- include('./partials/sidebar.ejs') %>

        <main class="flex-fill p-5 overflow-auto">

            <div class="container-fluid px-0 upload-container">

                <!-- PAGE HEADING -->
                <div class="page-heading">

                    <div>
                        <span class="page-eyebrow">
                            WORKFLOW CONFIGURATION
                        </span>

                        <h1 class="page-title">
                            Manage Document Types
                        </h1>

                        <p class="page-subtitle mb-0">
                            Manage document requirements for each
                            integration workflow stage.
                        </p>
                    </div>

                    <div class="page-heading-actions">
                        <a href="/" class="upload-back-link">
                            <span aria-hidden="true">←</span>
                            Back to Dashboard
                        </a>
                    </div>

                </div>


                <!-- ALERT -->
                <%- include('./partials/alerts.ejs') %>


                <!-- INFORMATION -->
                <div class="workflow-info-card mb-4">

                    <div class="workflow-info-icon">
                        i
                    </div>

                    <div>
                        <strong>
                            Document configuration information
                        </strong>

                        <p class="mb-0">
                            Changes to document types only apply to
                            newly created integrations. Existing
                            integrations retain their original
                            document configuration.
                        </p>
                    </div>

                </div>


                <!-- ADD DOCUMENT TYPE -->
                <div class="card shadow-sm border-0 rounded-lg mb-4">

                    <div class="card-body p-4">

                        <div class="workflow-section-heading">

                            <div>
                                <h6 class="font-weight-bold mb-1">
                                    Add New Document Type
                                </h6>

                                <small class="text-muted">
                                    Add a document requirement to a workflow stage.
                                </small>
                            </div>

                        </div>

                        <hr>

                        <form
                            action="/workflow_document_types"
                            method="POST"
                            id="addDocumentTypeForm"
                        >

                            <input
                                type="hidden"
                                name="_csrf"
                                value="<%= csrfToken %>"
                            >

                            <div class="form-row align-items-end">

                                <!-- DOCUMENT NAME -->
                                <div class="form-group col-lg-5">

                                    <label
                                        for="documentName"
                                        class="font-weight-bold"
                                    >
                                        Document Name
                                    </label>

                                    <input
                                        type="text"
                                        class="form-control workflow-input"
                                        id="documentName"
                                        name="documentName"
                                        maxlength="255"
                                        placeholder="Example: Form Pendaftaran API"
                                        required
                                    >

                                </div>


                                <!-- WORKFLOW STAGE -->
                                <div class="form-group col-lg-4">

                                    <label
                                        for="stageId"
                                        class="font-weight-bold"
                                    >
                                        Workflow Stage
                                    </label>

                                    <select
                                        class="form-control workflow-input"
                                        id="stageId"
                                        name="stageId"
                                        required
                                    >

                                        <option value="">
                                            Select Workflow Stage
                                        </option>

                                        <% stages.forEach(stage => { %>

                                            <option value="<%= stage.id %>">
                                                <%= stage.stage_order %>.
                                                <%= stage.name %>
                                                <%= stage.is_active
                                                    ? ""
                                                    : "(Inactive)" %>
                                            </option>

                                        <% }) %>

                                    </select>

                                </div>


                                <!-- REQUIRED -->
                                <div class="form-group col-lg-2">

                                    <div class="custom-control custom-checkbox mb-2">

                                        <input
                                            type="checkbox"
                                            class="custom-control-input"
                                            id="isRequired"
                                            name="isRequired"
                                            checked
                                        >

                                        <label
                                            class="custom-control-label font-weight-bold"
                                            for="isRequired"
                                        >
                                            Required
                                        </label>

                                    </div>

                                </div>


                                <!-- SUBMIT -->
                                <div class="form-group col-lg-1">

                                    <button
                                        type="submit"
                                        class="btn btn-primary btn-block"
                                    >
                                        Add
                                    </button>

                                </div>

                            </div>

                        </form>

                    </div>

                </div>


                <!-- DOCUMENT TYPE LIST -->
                <div class="card shadow-sm border-0 rounded-lg">

                    <div class="card-body p-4">

                        <div class="workflow-section-heading">

                            <div>
                                <h6 class="font-weight-bold mb-1">
                                    Document Type List
                                </h6>

                                <small class="text-muted">
                                    Manage all configured document requirements.
                                </small>
                            </div>

                            <div>
                                <span class="badge badge-light border px-3 py-2">
                                    <%= documents.length %> Document Types
                                </span>
                            </div>

                        </div>

                        <hr>


                        <% if (documents.length === 0) { %>

                            <div class="text-center py-5">

                                <div class="text-muted mb-2"
                                     style="font-size: 32px;">
                                    ▤
                                </div>

                                <h6 class="font-weight-bold">
                                    No document types found
                                </h6>

                                <p class="text-muted mb-0">
                                    Add your first document type
                                    using the form above.
                                </p>

                            </div>

                        <% } else { %>

                            <div class="table-responsive">

                                <table class="table table-hover mb-0">

                                    <thead class="thead-light">

                                        <tr>
                                            <th style="width: 55px;">
                                                #
                                            </th>

                                            <th>
                                                Document Name
                                            </th>

                                            <th>
                                                Workflow Stage
                                            </th>

                                            <th class="text-center">
                                                Requirement
                                            </th>

                                            <th class="text-center">
                                                Status
                                            </th>

                                            <th class="text-right">
                                                Action
                                            </th>
                                        </tr>

                                    </thead>


                                    <tbody>

                                        <% documents.forEach((document, index) => { %>

                                            <tr>

                                                <!-- NUMBER -->
                                                <td class="align-middle text-muted">
                                                    <%= index + 1 %>
                                                </td>


                                                <!-- DOCUMENT NAME -->
                                                <td class="align-middle">

                                                    <div class="font-weight-bold">
                                                        <%= document.document_name %>
                                                    </div>

                                                    <small class="text-muted">
                                                        ID: <%= document.id %>
                                                    </small>

                                                </td>


                                                <!-- STAGE -->
                                                <td class="align-middle">

                                                    <div>
                                                        <%= document.stage_name %>
                                                    </div>

                                                    <small class="text-muted">
                                                        Stage <%= document.stage_order %>

                                                        <% if (!document.stage_is_active) { %>
                                                            · Inactive
                                                        <% } %>
                                                    </small>

                                                </td>


                                                <!-- REQUIREMENT -->
                                                <td class="align-middle text-center">

                                                    <% if (document.is_required) { %>

                                                        <span class="badge badge-primary px-3 py-2">
                                                            Required
                                                        </span>

                                                    <% } else { %>

                                                        <span class="badge badge-secondary px-3 py-2">
                                                            Optional
                                                        </span>

                                                    <% } %>

                                                </td>


                                                <!-- STATUS -->
                                                <td class="align-middle text-center">

                                                    <% if (document.is_active) { %>

                                                        <span class="badge badge-success px-3 py-2">
                                                            Active
                                                        </span>

                                                    <% } else { %>

                                                        <span class="badge badge-secondary px-3 py-2">
                                                            Inactive
                                                        </span>

                                                    <% } %>

                                                </td>


                                                <!-- ACTION -->
                                                <td class="align-middle text-right">

                                                    <div class="d-inline-flex">

                                                        <!-- EDIT -->
                                                        <button
                                                            type="button"
                                                            class="btn btn-sm btn-outline-primary mr-2"
                                                            data-toggle="modal"
                                                            data-target="#editDocumentModal<%= document.id %>"
                                                        >
                                                            Edit
                                                        </button>


                                                        <!-- TOGGLE -->
                                                        <form
                                                            action="/workflow_document_types/<%= document.id %>/toggle"
                                                            method="POST"
                                                            class="m-0"
                                                            onsubmit="return confirm('Are you sure you want to <%= document.is_active ? 'deactivate' : 'activate' %> this document type?');"
                                                        >

                                                            <input
                                                                type="hidden"
                                                                name="_csrf"
                                                                value="<%= csrfToken %>"
                                                            >

                                                            <button
                                                                type="submit"
                                                                class="btn btn-sm <%= document.is_active ? 'btn-outline-danger' : 'btn-outline-success' %>"
                                                            >
                                                                <%= document.is_active
                                                                    ? "Deactivate"
                                                                    : "Activate" %>
                                                            </button>

                                                        </form>

                                                    </div>

                                                </td>

                                            </tr>


                                            <!-- EDIT MODAL -->
                                            <div
                                                class="modal fade"
                                                id="editDocumentModal<%= document.id %>"
                                                tabindex="-1"
                                                role="dialog"
                                                aria-hidden="true"
                                            >

                                                <div
                                                    class="modal-dialog modal-dialog-centered"
                                                    role="document"
                                                >

                                                    <div class="modal-content border-0 shadow">

                                                        <form
                                                            action="/workflow_document_types/<%= document.id %>/update"
                                                            method="POST"
                                                        >

                                                            <input
                                                                type="hidden"
                                                                name="_csrf"
                                                                value="<%= csrfToken %>"
                                                            >


                                                            <div class="modal-header">

                                                                <h5 class="modal-title font-weight-bold">
                                                                    Edit Document Type
                                                                </h5>

                                                                <button
                                                                    type="button"
                                                                    class="close"
                                                                    data-dismiss="modal"
                                                                    aria-label="Close"
                                                                >
                                                                    <span aria-hidden="true">
                                                                        &times;
                                                                    </span>
                                                                </button>

                                                            </div>


                                                            <div class="modal-body">

                                                                <!-- NAME -->
                                                                <div class="form-group">

                                                                    <label
                                                                        for="editDocumentName<%= document.id %>"
                                                                        class="font-weight-bold"
                                                                    >
                                                                        Document Name
                                                                    </label>

                                                                    <input
                                                                        type="text"
                                                                        class="form-control workflow-input"
                                                                        id="editDocumentName<%= document.id %>"
                                                                        name="documentName"
                                                                        maxlength="255"
                                                                        value="<%= document.document_name %>"
                                                                        required
                                                                    >

                                                                </div>


                                                                <!-- STAGE -->
                                                                <div class="form-group">

                                                                    <label
                                                                        for="editStage<%= document.id %>"
                                                                        class="font-weight-bold"
                                                                    >
                                                                        Workflow Stage
                                                                    </label>

                                                                    <select
                                                                        class="form-control workflow-input"
                                                                        id="editStage<%= document.id %>"
                                                                        name="stageId"
                                                                        required
                                                                    >

                                                                        <% stages.forEach(stage => { %>

                                                                            <option
                                                                                value="<%= stage.id %>"
                                                                                <%= Number(document.stage_id) === Number(stage.id)
                                                                                    ? "selected"
                                                                                    : "" %>
                                                                            >
                                                                                <%= stage.stage_order %>.
                                                                                <%= stage.name %>
                                                                                <%= stage.is_active
                                                                                    ? ""
                                                                                    : "(Inactive)" %>
                                                                            </option>

                                                                        <% }) %>

                                                                    </select>

                                                                </div>


                                                                <!-- REQUIRED -->
                                                                <div class="custom-control custom-checkbox">

                                                                    <input
                                                                        type="checkbox"
                                                                        class="custom-control-input"
                                                                        id="editRequired<%= document.id %>"
                                                                        name="isRequired"
                                                                        <%= document.is_required
                                                                            ? "checked"
                                                                            : "" %>
                                                                    >

                                                                    <label
                                                                        class="custom-control-label font-weight-bold"
                                                                        for="editRequired<%= document.id %>"
                                                                    >
                                                                        Required Document
                                                                    </label>

                                                                </div>

                                                            </div>


                                                            <div class="modal-footer">

                                                                <button
                                                                    type="button"
                                                                    class="btn btn-light"
                                                                    data-dismiss="modal"
                                                                >
                                                                    Cancel
                                                                </button>

                                                                <button
                                                                    type="submit"
                                                                    class="btn btn-primary px-4"
                                                                >
                                                                    Save Changes
                                                                </button>

                                                            </div>

                                                        </form>

                                                    </div>

                                                </div>

                                            </div>

                                        <% }) %>

                                    </tbody>

                                </table>

                            </div>

                        <% } %>

                    </div>

                </div>

            </div>

        </main>

    </div>


    <script src="https://code.jquery.com/jquery-3.4.1.slim.min.js"></script>

    <script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.0/dist/umd/popper.min.js"></script>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/js/bootstrap.min.js"></script>

</body>
</html>













<% documents.forEach(document => { %>

    <div
        class="modal fade"
        id="editDocumentModal<%= document.id %>"
        tabindex="-1"
        role="dialog"
        aria-hidden="true"
    >

        <div
            class="modal-dialog modal-dialog-centered"
            role="document"
        >

            <div class="modal-content border-0 shadow">

                <form
                    action="/workflow_document_types/<%= document.id %>/update"
                    method="POST"
                >

                    <input
                        type="hidden"
                        name="_csrf"
                        value="<%= csrfToken %>"
                    >

                    <div class="modal-header">

                        <h5 class="modal-title font-weight-bold">
                            Edit Document Type
                        </h5>

                        <button
                            type="button"
                            class="close"
                            data-dismiss="modal"
                        >
                            <span>&times;</span>
                        </button>

                    </div>

                    <div class="modal-body">

                        <div class="form-group">

                            <label class="font-weight-bold">
                                Document Name
                            </label>

                            <input
                                type="text"
                                class="form-control workflow-input"
                                name="documentName"
                                maxlength="255"
                                value="<%= document.document_name %>"
                                required
                            >

                        </div>

                        <div class="form-group">

                            <label class="font-weight-bold">
                                Workflow Stage
                            </label>

                            <select
                                class="form-control workflow-input"
                                name="stageId"
                                required
                            >

                                <% stages.forEach(stage => { %>

                                    <option
                                        value="<%= stage.id %>"
                                        <%= Number(document.stage_id) === Number(stage.id)
                                            ? "selected"
                                            : "" %>
                                    >
                                        <%= stage.stage_order %>.
                                        <%= stage.name %>
                                        <%= stage.is_active ? "" : "(Inactive)" %>
                                    </option>

                                <% }) %>

                            </select>

                        </div>

                        <div class="custom-control custom-checkbox">

                            <input
                                type="checkbox"
                                class="custom-control-input"
                                id="editRequired<%= document.id %>"
                                name="isRequired"
                                <%= document.is_required ? "checked" : "" %>
                            >

                            <label
                                class="custom-control-label font-weight-bold"
                                for="editRequired<%= document.id %>"
                            >
                                Required Document
                            </label>

                        </div>

                    </div>

                    <div class="modal-footer">

                        <button
                            type="button"
                            class="btn btn-light"
                            data-dismiss="modal"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            class="btn btn-primary px-4"
                        >
                            Save Changes
                        </button>

                    </div>

                </form>

            </div>

        </div>

    </div>

<% }) %>





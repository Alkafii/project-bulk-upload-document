function checkAdmin(req, res, next) {
    if (!req.session?.userId) {
        return res.redirect("/login");
    }

    if (req.session.role !== "admin") {
        req.flash(
            "error",
            "Anda tidak memiliki akses untuk mengubah konfigurasi upload."
        );

        return res.redirect("/");
    }

    return next();
}






router.get("/upload_config", checkAdmin, async (req, res) => {
    try {
        const settingsResult = await db.query(
            `SELECT
                max_file_mb,
                max_files,
                max_total_mb
             FROM upload_settings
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

        return res.render("upload_config.ejs", {
            settings,
            allowedExtensions: extensionsResult.rows,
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

        // Validasi angka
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

        // Validasi hubungan ukuran file dan total upload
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

        // Pastikan semua ID ekstensi memang tersedia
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

        // Update konfigurasi utama
        const settingsUpdate = await client.query(
            `UPDATE upload_settings
             SET
                max_file_mb = $1,
                max_files = $2,
                max_total_mb = $3,
                updated_at = CURRENT_TIMESTAMP
             WHERE id = 1
             RETURNING id`,
            [
                maxFileMB,
                maxFiles,
                maxTotalMB
            ]
        );

        if (settingsUpdate.rowCount === 0) {
            throw new Error(
                "Data konfigurasi upload tidak ditemukan."
            );
        }

        // Nonaktifkan seluruh ekstensi terlebih dahulu
        await client.query(
            `UPDATE upload_allowed_extensions
             SET is_active = FALSE`
        );

        // Aktifkan kembali ekstensi yang dipilih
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











<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <title>Upload Configuration</title>

    <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/css/bootstrap.min.css"
    >

    <link rel="stylesheet" href="/style/style.css">
</head>

<body class="bg-light">

    <div class="d-flex upload-page">

        <%- include('./partials/sidebar.ejs') %>

        <main class="flex-fill p-4 w-100">

            <div class="container-fluid upload-container">

                <div class="sticky-top bg-light py-3 px-2 mb-3 api-page-header">

                    <a href="/" class="font-weight-bold">
                        ‹ Back
                    </a>

                    <h3 class="text-primary font-weight-bold mt-3 mb-1">
                        Upload Configuration
                    </h3>

                    <small class="text-muted">
                        Manage document upload limits and allowed file extensions.
                    </small>

                </div>

                <%- include('./partials/alerts.ejs') %>

                <form
                    action="/upload_config"
                    method="POST"
                    id="uploadConfigForm"
                >

                    <input
                        type="hidden"
                        name="_csrf"
                        value="<%= csrfToken %>"
                    >

                    <!-- Upload Limits -->

                    <div class="card shadow-sm border-0 rounded-lg mb-4">

                        <div class="card-body p-4">

                            <div class="mb-3">

                                <h6 class="font-weight-bold mb-1">
                                    Upload Limits
                                </h6>

                                <small class="text-muted">
                                    Configure the maximum upload size and file quantity.
                                </small>

                            </div>

                            <hr>

                            <div class="form-row">

                                <!-- Max File MB -->

                                <div class="form-group col-md-4">

                                    <label for="maxFileMB" class="font-weight-bold">
                                        Max MB per File
                                    </label>

                                    <input
                                        type="number"
                                        class="form-control"
                                        id="maxFileMB"
                                        name="maxFileMB"
                                        min="1"
                                        step="1"
                                        value="<%= settings.max_file_mb %>"
                                        required
                                    >

                                    <small class="form-text text-muted">
                                        Maximum size allowed for each document.
                                    </small>

                                </div>

                                <!-- Max Files -->

                                <div class="form-group col-md-4">

                                    <label for="maxFiles" class="font-weight-bold">
                                        Max Files
                                    </label>

                                    <input
                                        type="number"
                                        class="form-control"
                                        id="maxFiles"
                                        name="maxFiles"
                                        min="1"
                                        step="1"
                                        value="<%= settings.max_files %>"
                                        required
                                    >

                                    <small class="form-text text-muted">
                                        Maximum number of files in one upload.
                                    </small>

                                </div>

                                <!-- Max Total MB -->

                                <div class="form-group col-md-4">

                                    <label for="maxTotalMB" class="font-weight-bold">
                                        Max Total MB
                                    </label>

                                    <input
                                        type="number"
                                        class="form-control"
                                        id="maxTotalMB"
                                        name="maxTotalMB"
                                        min="1"
                                        step="1"
                                        value="<%= settings.max_total_mb %>"
                                        required
                                    >

                                    <small class="form-text text-muted">
                                        Maximum combined size of all uploaded files.
                                    </small>

                                </div>

                            </div>

                            <div class="alert alert-info mb-0">

                                <strong>Upload limit information</strong>

                                <div class="small mt-1">
                                    Each document must not exceed the per-file limit.
                                    The combined size and number of documents must also
                                    remain within the configured limits.
                                </div>

                            </div>

                        </div>

                    </div>


                    <!-- Allowed Extensions -->

                    <div class="card shadow-sm border-0 rounded-lg mb-4">

                        <div class="card-body p-4">

                            <div class="d-flex justify-content-between align-items-start flex-wrap mb-3">

                                <div>

                                    <h6 class="font-weight-bold mb-1">
                                        Allowed File Extensions
                                    </h6>

                                    <small class="text-muted">
                                        Select the document formats accepted by the application.
                                    </small>

                                </div>

                                <small class="text-muted mt-1">
                                    <%= allowedExtensions.filter(item => item.is_active).length %>
                                    active formats
                                </small>

                            </div>

                            <hr>

                            <% if (allowedExtensions.length === 0) { %>

                                <div class="text-center text-muted py-4">
                                    No file extensions configured.
                                </div>

                            <% } else { %>

                                <div class="form-row">

                                    <% allowedExtensions.forEach(item => { %>

                                        <div class="col-md-4 col-sm-6 mb-3">

                                            <div class="border rounded p-3 h-100">

                                                <div class="custom-control custom-checkbox">

                                                    <input
                                                        type="checkbox"
                                                        class="custom-control-input extension-checkbox"
                                                        id="extension_<%= item.id %>"
                                                        name="allowedExtensions"
                                                        value="<%= item.id %>"
                                                        <%= item.is_active ? "checked" : "" %>
                                                    >

                                                    <label
                                                        class="custom-control-label font-weight-bold"
                                                        for="extension_<%= item.id %>"
                                                    >
                                                        <%= item.extension.toUpperCase() %>
                                                    </label>

                                                </div>

                                                <small class="text-muted d-block mt-2">
                                                    <%= item.mime_types.join(", ") %>
                                                </small>

                                            </div>

                                        </div>

                                    <% }) %>

                                </div>

                            <% } %>

                        </div>

                    </div>


                    <!-- Save Button -->

                    <div class="d-flex justify-content-end mb-4">

                        <button
                            type="submit"
                            class="btn btn-primary px-4"
                            id="saveUploadConfig"
                        >
                            Save Configuration
                        </button>

                    </div>

                </form>

            </div>

        </main>

    </div>


    <script>
        (() => {
            "use strict";

            const form = document.getElementById(
                "uploadConfigForm"
            );

            const maxFileMB = document.getElementById(
                "maxFileMB"
            );

            const maxFiles = document.getElementById(
                "maxFiles"
            );

            const maxTotalMB = document.getElementById(
                "maxTotalMB"
            );

            const saveButton = document.getElementById(
                "saveUploadConfig"
            );

            if (
                !form ||
                !maxFileMB ||
                !maxFiles ||
                !maxTotalMB ||
                !saveButton
            ) {
                return;
            }

            form.addEventListener("submit", (event) => {

                const fileSize = Number(maxFileMB.value);
                const fileCount = Number(maxFiles.value);
                const totalSize = Number(maxTotalMB.value);

                const activeExtensions = document.querySelectorAll(
                    ".extension-checkbox:checked"
                );

                if (
                    !Number.isInteger(fileSize) ||
                    !Number.isInteger(fileCount) ||
                    !Number.isInteger(totalSize) ||
                    fileSize <= 0 ||
                    fileCount <= 0 ||
                    totalSize <= 0
                ) {
                    event.preventDefault();

                    alert(
                        "All upload limits must be positive whole numbers."
                    );

                    return;
                }

                if (totalSize < fileSize) {
                    event.preventDefault();

                    alert(
                        "Max Total MB cannot be smaller than Max MB per File."
                    );

                    return;
                }

                if (activeExtensions.length === 0) {
                    event.preventDefault();

                    alert(
                        "Select at least one allowed file extension."
                    );

                    return;
                }

                saveButton.disabled = true;
                saveButton.textContent = "Saving...";

            });

        })();
    </script>

</body>
</html>
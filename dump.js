
router.get("/add_api", checkAuth, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, api_name
             FROM api_name
             ORDER BY api_name ASC`
        );

        let rowsData = "";

        if (result.rows.length === 0) {
            rowsData = `
                <tr>
                    <td colspan="3" class="text-center text-muted py-4">
                        No registered API names found.
                    </td>
                </tr>
            `;
        } else {
            for (let i = 0; i < result.rows.length; i++) {
                const item = result.rows[i];

                rowsData += `
                    <tr class="align-middle">
                        <td class="text-center text-muted font-weight-bold">
                            ${i + 1}
                        </td>

                        <td class="font-weight-bold">
                            ${escapeHTML(item.api_name)}
                        </td>

                        <td class="text-center text-nowrap">
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-primary mr-1"
                                data-toggle="modal"
                                data-target="#modalEditApi"
                                data-id="${item.id}"
                                data-name="${escapeHTML(item.api_name)}"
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


// CREATE API NAME
router.post("/add_api", checkAuth, async (req, res) => {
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


// UPDATE API NAME
router.post("/add_api/update", checkAuth, async (req, res) => {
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
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [apiName, id]
        );

        // Sinkronkan nama API pada data integrasi yang sudah ada.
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


// DELETE API NAME
router.post("/add_api/delete", checkAuth, async (req, res) => {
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










<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <title>Manage API Name</title>

    <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/css/bootstrap.min.css"
        integrity="sha384-Vkoo8x4CGsO3+Hhxv8T/Q5PaXtkKtu6ug5TOeNV6gBiFeWPGFN9MuhOf23Q9Ifjh"
        crossorigin="anonymous"
    >

    <link rel="stylesheet" href="/style/style.css">
</head>

<body class="bg-light">

    <div class="d-flex w-100" style="min-height: 100vh;">

        <%- include('./partials/sidebar.ejs') %>

        <main class="flex-fill p-5 overflow-auto">

            <div class="container-fluid px-0">

                <div class="mb-4">
                    <h3 class="font-weight-bold text-primary mb-2">
                        Manage API Name
                    </h3>

                    <p class="text-muted mb-0">
                        Manage the list of API names used during integration uploads.
                    </p>
                </div>

                <%- include('./partials/alerts.ejs') %>

                <!-- ADD API NAME -->
                <div class="card shadow-sm border-0 rounded-lg mb-4">

                    <div class="card-body p-4">

                        <h6 class="font-weight-bold mb-3">
                            Add New API
                        </h6>

                        <hr>

                        <form
                            action="/add_api"
                            method="POST"
                            id="formAddApi"
                        >

                            <input
                                type="hidden"
                                name="_csrf"
                                value="<%= csrfToken %>"
                            >

                            <div class="form-group">

                                <label for="apiName">
                                    API Name
                                    <span class="text-danger">*</span>
                                </label>

                                <input
                                    type="text"
                                    class="form-control"
                                    id="apiName"
                                    name="apiName"
                                    placeholder="Example: QRIS MPM SNAP"
                                    maxlength="150"
                                    autocomplete="off"
                                    required
                                >

                                <small class="form-text text-muted">
                                    API Name maksimal 150 karakter.
                                </small>

                            </div>

                            <div class="d-flex justify-content-end">

                                <button
                                    type="reset"
                                    class="btn btn-light text-secondary mr-2"
                                >
                                    Reset
                                </button>

                                <button
                                    type="submit"
                                    class="btn btn-primary px-4"
                                >
                                    Save
                                </button>

                            </div>

                        </form>

                    </div>

                </div>


                <!-- API NAME TABLE -->
                <div class="card shadow-sm border-0 rounded-lg overflow-hidden">

                    <div class="card-body p-4">

                        <div class="d-flex justify-content-between align-items-center mb-3">

                            <h6 class="font-weight-bold mb-0">
                                Registered API
                            </h6>

                            <span class="badge badge-primary px-2 py-1">
                                Found <%= dataLength %> API
                            </span>

                        </div>

                        <hr>

                        <div class="table-responsive">

                            <table class="table table-hover mb-0">

                                <thead class="bg-primary text-white">
                                    <tr>
                                        <th width="10%" class="text-center">
                                            No
                                        </th>

                                        <th width="60%">
                                            API Name
                                        </th>

                                        <th width="30%" class="text-center">
                                            Action
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    <%- rowsData %>
                                </tbody>

                            </table>

                        </div>

                    </div>

                </div>

            </div>

        </main>

    </div>


    <!-- EDIT API MODAL -->
    <div
        class="modal fade"
        id="modalEditApi"
        tabindex="-1"
        role="dialog"
        aria-labelledby="modalEditApiTitle"
        aria-hidden="true"
    >

        <div class="modal-dialog modal-dialog-centered" role="document">

            <form
                action="/add_api/update"
                method="POST"
                class="modal-content"
                id="formEditApi"
            >

                <div class="modal-header">

                    <h5 class="modal-title" id="modalEditApiTitle">
                        Edit API Name
                    </h5>

                    <button
                        type="button"
                        class="close"
                        data-dismiss="modal"
                        aria-label="Close"
                    >
                        <span aria-hidden="true">&times;</span>
                    </button>

                </div>

                <div class="modal-body">

                    <input
                        type="hidden"
                        name="_csrf"
                        value="<%= csrfToken %>"
                    >

                    <input
                        type="hidden"
                        name="id"
                        id="editApiId"
                    >

                    <div class="form-group mb-0">

                        <label for="editApiName">
                            API Name
                            <span class="text-danger">*</span>
                        </label>

                        <input
                            type="text"
                            class="form-control"
                            id="editApiName"
                            name="apiName"
                            maxlength="150"
                            required
                        >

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
                        class="btn btn-primary"
                    >
                        Save Changes
                    </button>

                </div>

            </form>

        </div>

    </div>


    <!-- DELETE API MODAL -->
    <div
        class="modal fade"
        id="modalDeleteApi"
        tabindex="-1"
        role="dialog"
        aria-labelledby="modalDeleteApiTitle"
        aria-hidden="true"
    >

        <div class="modal-dialog modal-dialog-centered" role="document">

            <form
                action="/add_api/delete"
                method="POST"
                class="modal-content"
                id="formDeleteApi"
            >

                <div class="modal-header">

                    <h5 class="modal-title" id="modalDeleteApiTitle">
                        Delete API Name
                    </h5>

                    <button
                        type="button"
                        class="close"
                        data-dismiss="modal"
                        aria-label="Close"
                    >
                        <span aria-hidden="true">&times;</span>
                    </button>

                </div>

                <div class="modal-body">

                    <input
                        type="hidden"
                        name="_csrf"
                        value="<%= csrfToken %>"
                    >

                    <input
                        type="hidden"
                        name="id"
                        id="deleteApiId"
                    >

                    <p class="mb-0">
                        Are you sure you want to delete API Name
                        <strong id="deleteApiName"></strong>?
                    </p>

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
                        class="btn btn-danger"
                    >
                        Delete
                    </button>

                </div>

            </form>

        </div>

    </div>


    <script src="https://code.jquery.com/jquery-3.4.1.slim.min.js"></script>

    <script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.0/dist/umd/popper.min.js"></script>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/js/bootstrap.min.js"></script>

    <script>
        (() => {
            "use strict";

            const editModal = document.getElementById("modalEditApi");
            const deleteModal = document.getElementById("modalDeleteApi");

            // EDIT API
            $(editModal).on("show.bs.modal", function (event) {

                const button = event.relatedTarget;

                document.getElementById("editApiId").value =
                    button.getAttribute("data-id");

                document.getElementById("editApiName").value =
                    button.getAttribute("data-name");

            });

            $(editModal).on("shown.bs.modal", function () {
                document.getElementById("editApiName").focus();
            });


            // DELETE API
            $(deleteModal).on("show.bs.modal", function (event) {

                const button = event.relatedTarget;

                document.getElementById("deleteApiId").value =
                    button.getAttribute("data-id");

                document.getElementById("deleteApiName").textContent =
                    button.getAttribute("data-name");

            });

        })();
    </script>

</body>
</html>






<li>
    <a href="/add_api" class="sidebar-link">
        <span class="sidebar-link-icon">⚙</span>
        <span>Manage API Name</span>
    </a>
</li>






SELECT *
FROM api_name
ORDER BY id;


CREATE UNIQUE INDEX IF NOT EXISTS unique_api_name_lower
ON api_name (LOWER(TRIM(api_name)));
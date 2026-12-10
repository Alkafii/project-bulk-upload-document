workflow_config_edit_modal.ejs


<%
    const isStage = modalType === "stage";

    const modalId = isStage
        ? `editStageModal${item.id}`
        : `editDocumentModal${item.id}`;

    const formAction = isStage
        ? `/workflow_stages/${item.id}/update`
        : `/workflow_document_types/${item.id}/update`;

    const itemIsActive = Boolean(item.is_active);
%>

<div
    class="modal fade workflow-edit-modal"
    id="<%= modalId %>"
    tabindex="-1"
    role="dialog"
    aria-hidden="true"
>
    <div class="modal-dialog modal-dialog-centered" role="document">
        <div class="modal-content border-0 shadow">

            <form action="<%= formAction %>" method="POST">

                <input
                    type="hidden"
                    name="_csrf"
                    value="<%= csrfToken %>"
                >

                <div class="modal-header">
                    <div>
                        <h5 class="modal-title font-weight-bold">
                            <%= isStage ? "Edit Workflow Stage" : "Edit Document Type" %>
                        </h5>

                        <small class="text-muted">
                            Update configuration and availability.
                        </small>
                    </div>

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

                    <% if (isStage) { %>

                        <div class="form-group">
                            <label
                                for="editStageName<%= item.id %>"
                                class="font-weight-bold"
                            >
                                Stage Name
                            </label>

                            <input
                                type="text"
                                class="form-control workflow-input"
                                id="editStageName<%= item.id %>"
                                name="name"
                                maxlength="150"
                                value="<%= item.name %>"
                                required
                            >
                        </div>

                        <div class="form-group mb-4">
                            <label
                                for="editStageOrder<%= item.id %>"
                                class="font-weight-bold"
                            >
                                Position
                            </label>

                            <select
                                class="form-control workflow-input"
                                id="editStageOrder<%= item.id %>"
                                name="stageOrder"
                                required
                            >
                                <% for (let i = 1; i <= stages.length; i++) { %>
                                    <option
                                        value="<%= i %>"
                                        <%= Number(item.stage_order) === i ? "selected" : "" %>
                                    >
                                        Position <%= i %>
                                    </option>
                                <% } %>
                            </select>
                        </div>

                    <% } else { %>

                        <div class="form-group">
                            <label
                                for="editDocumentName<%= item.id %>"
                                class="font-weight-bold"
                            >
                                Document Name
                            </label>

                            <input
                                type="text"
                                class="form-control workflow-input"
                                id="editDocumentName<%= item.id %>"
                                name="documentName"
                                maxlength="255"
                                value="<%= item.document_name %>"
                                required
                            >
                        </div>

                        <div class="form-group">
                            <label
                                for="editDocumentStage<%= item.id %>"
                                class="font-weight-bold"
                            >
                                Workflow Stage
                            </label>

                            <select
                                class="form-control workflow-input"
                                id="editDocumentStage<%= item.id %>"
                                name="stageId"
                                required
                            >
                                <% stages.forEach(stage => { %>
                                    <option
                                        value="<%= stage.id %>"
                                        <%= Number(item.stage_id) === Number(stage.id) ? "selected" : "" %>
                                    >
                                        <%= stage.stage_order %>. <%= stage.name %>
                                        <%= stage.is_active ? "" : "(Inactive)" %>
                                    </option>
                                <% }) %>
                            </select>
                        </div>

                        <div class="custom-control custom-checkbox mb-4">
                            <input
                                type="checkbox"
                                class="custom-control-input"
                                id="editRequired<%= item.id %>"
                                name="isRequired"
                                <%= item.is_required ? "checked" : "" %>
                            >

                            <label
                                class="custom-control-label font-weight-bold"
                                for="editRequired<%= item.id %>"
                            >
                                Required Document
                            </label>
                        </div>

                    <% } %>

                    <div class="workflow-modal-status-panel">

                        <div class="workflow-modal-status-information">
                            <strong>Availability</strong>

                            <small>
                                <%= isStage
                                    ? "Determine whether this stage is available for new workflow configurations."
                                    : "Determine whether this document type is available for new workflow configurations."
                                %>
                            </small>
                        </div>

                        <div class="custom-control custom-switch workflow-modal-switch">
                            <input
                                type="checkbox"
                                class="custom-control-input"
                                id="editActive<%= modalType %><%= item.id %>"
                                name="isActive"
                                value="true"
                                <%= itemIsActive ? "checked" : "" %>
                            >

                            <label
                                class="custom-control-label"
                                for="editActive<%= modalType %><%= item.id %>"
                            >
                                <span class="workflow-modal-active-label">
                                    <%= itemIsActive ? "Active" : "Inactive" %>
                                </span>
                            </label>
                        </div>

                    </div>

                    <div class="workflow-modal-note">
                        <span>i</span>

                        <p>
                            Changes apply to newly created integrations.
                            Existing integrations retain their original workflow configuration.
                        </p>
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









<div class="workflow-actions">

    <button
        type="button"
        class="btn btn-sm btn-outline-primary"
        data-toggle="modal"
        data-target="#editStageModal<%= stage.id %>"
    >
        Edit
    </button>

    <form
        action="/workflow_stages/<%= stage.id %>/delete"
        method="POST"
        class="m-0"
        data-confirm-modal="true"
        data-confirm-title="Delete Workflow Stage"
        data-confirm-message="Are you sure you want to permanently delete this workflow stage?"
        data-confirm-detail="This action cannot be undone. A stage can only be deleted if it has no document types and has never been used by an integration."
        data-confirm-label="Delete Permanently"
        data-confirm-class="btn-danger"
    >
        <input
            type="hidden"
            name="_csrf"
            value="<%= csrfToken %>"
        >

        <button
            type="submit"
            class="btn btn-sm btn-outline-danger"
        >
            Delete
        </button>
    </form>

</div>

<%- include('./partials/workflow_config_edit_modal.ejs', {
    modalType: 'stage',
    item: stage,
    stages: stages,
    csrfToken: csrfToken
}) %>










<div class="workflow-actions">


<div class="workflow-actions">

    <button
        type="button"
        class="btn btn-sm btn-outline-primary"
        data-toggle="modal"
        data-target="#editDocumentModal<%= document.id %>"
    >
        Edit
    </button>

    <form
        action="/workflow_document_types/<%= document.id %>/delete"
        method="POST"
        class="m-0"
        data-confirm-modal="true"
        data-confirm-title="Delete Document Type"
        data-confirm-message="Are you sure you want to permanently delete this document type?"
        data-confirm-detail="This action cannot be undone. Deletion is only allowed if this document type has never been used by an integration."
        data-confirm-label="Delete Permanently"
        data-confirm-class="btn-danger"
    >
        <input
            type="hidden"
            name="_csrf"
            value="<%= csrfToken %>"
        >

        <button
            type="submit"
            class="btn btn-sm btn-outline-danger"
        >
            Delete
        </button>
    </form>

</div>










<% documents.forEach(document => { %>

    <%- include('./partials/workflow_config_edit_modal.ejs', {
        modalType: 'document',
        item: document,
        stages: stages,
        csrfToken: csrfToken
    }) %>

<% }) %>










/**
 * POST:
 * Mengubah nama, urutan, dan status aktif tahapan.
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
            const isActive = req.body.isActive === "true";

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
                `SELECT id, stage_order, is_active
                 FROM workflow_stages
                 ORDER BY stage_order ASC
                 FOR UPDATE`
            );

            const currentIds = currentResult.rows.map(
                item => Number(item.id)
            );

            const currentStage = currentResult.rows.find(
                item => Number(item.id) === id
            );

            if (!currentStage) {
                throw new Error(
                    "Tahapan workflow tidak ditemukan."
                );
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

            // Minimal harus ada satu stage yang aktif.
            if (currentStage.is_active && !isActive) {
                const activeCountResult = await client.query(
                    `SELECT COUNT(*)::int AS total
                     FROM workflow_stages
                     WHERE is_active = TRUE`
                );

                if (activeCountResult.rows[0].total <= 1) {
                    throw new Error(
                        "Minimal harus ada satu tahapan workflow yang aktif."
                    );
                }
            }

            await client.query(
                `UPDATE workflow_stages
                 SET name = $1,
                     is_active = $2,
                     updated_at = $3
                 WHERE id = $4`,
                [
                    name,
                    isActive,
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

            await reorderStages(
                client,
                reorderedIds
            );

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


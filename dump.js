
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <title>Manage Workflow Stages</title>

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
                            Manage Workflow Stages
                        </h1>

                        <p class="page-subtitle mb-0">
                            Manage the stages used in the document
                            integration workflow.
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
                        <strong>Workflow configuration information</strong>

                        <p class="mb-0">
                            Changes to workflow stages only apply to
                            newly created integrations. Existing
                            integrations will retain their original
                            workflow configuration.
                        </p>
                    </div>

                </div>


                <!-- ADD STAGE -->
                <div class="card shadow-sm border-0 rounded-lg mb-4">

                    <div class="card-body p-4">

                        <div class="workflow-section-heading">
                            <div>
                                <h6 class="font-weight-bold mb-1">
                                    Add New Stage
                                </h6>

                                <small class="text-muted">
                                    Add a new stage to the integration workflow.
                                </small>
                            </div>
                        </div>

                        <hr>

                        <form
                            action="/workflow_stages"
                            method="POST"
                            id="addStageForm"
                        >

                            <input
                                type="hidden"
                                name="_csrf"
                                value="<%= csrfToken %>"
                            >

                            <div class="form-row align-items-end">

                                <div class="form-group col-md-7 mb-md-0">

                                    <label
                                        for="stageName"
                                        class="font-weight-bold"
                                    >
                                        Stage Name
                                    </label>

                                    <input
                                        type="text"
                                        class="form-control workflow-input"
                                        id="stageName"
                                        name="name"
                                        maxlength="150"
                                        placeholder="Example: Initial Integration"
                                        required
                                    >

                                </div>


                                <div class="form-group col-md-3 mb-md-0">

                                    <label
                                        for="stageOrder"
                                        class="font-weight-bold"
                                    >
                                        Position
                                    </label>

                                    <select
                                        class="form-control workflow-input"
                                        id="stageOrder"
                                        name="stageOrder"
                                        required
                                    >

                                        <% for (
                                            let i = 1;
                                            i <= stages.length + 1;
                                            i++
                                        ) { %>

                                            <option
                                                value="<%= i %>"
                                                <%= i === stages.length + 1
                                                    ? "selected"
                                                    : "" %>
                                            >
                                                Position <%= i %>
                                            </option>

                                        <% } %>

                                    </select>

                                </div>


                                <div class="form-group col-md-2 mb-md-0">

                                    <button
                                        type="submit"
                                        class="btn btn-primary workflow-add-btn w-100"
                                    >
                                        + Add Stage
                                    </button>

                                </div>

                            </div>

                        </form>

                    </div>

                </div>


                <!-- STAGE LIST -->
                <div class="card shadow-sm border-0 rounded-lg">

                    <div class="card-body p-4">

                        <div class="d-flex justify-content-between align-items-start flex-wrap mb-3">

                            <div>
                                <h6 class="font-weight-bold mb-1">
                                    Workflow Stages
                                </h6>

                                <small class="text-muted">
                                    Manage stage names, order, and availability.
                                </small>
                            </div>

                            <span class="workflow-count">
                                <%= stages.length %> stages
                            </span>

                        </div>

                        <hr>

                        <% if (stages.length === 0) { %>

                            <div class="workflow-empty-state">
                                <div class="workflow-empty-icon">
                                    ⇄
                                </div>

                                <strong>No workflow stages found</strong>

                                <p class="text-muted mb-0">
                                    Add your first workflow stage using
                                    the form above.
                                </p>
                            </div>

                        <% } else { %>

                            <div class="table-responsive">

                                <table class="table workflow-stage-table">

                                    <thead>
                                        <tr>
                                            <th class="text-center">
                                                Position
                                            </th>

                                            <th>
                                                Stage Name
                                            </th>

                                            <th class="text-center">
                                                Document Types
                                            </th>

                                            <th class="text-center">
                                                Status
                                            </th>

                                            <th class="text-right">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        <% stages.forEach(stage => { %>

                                            <tr>

                                                <!-- POSITION -->
                                                <td class="text-center">
                                                    <span class="workflow-position">
                                                        <%= stage.stage_order %>
                                                    </span>
                                                </td>


                                                <!-- NAME -->
                                                <td>
                                                    <div class="workflow-stage-name">
                                                        <%= stage.name %>
                                                    </div>

                                                    <small class="text-muted">
                                                        Stage ID: <%= stage.id %>
                                                    </small>
                                                </td>


                                                <!-- DOCUMENT TYPES -->
                                                <td class="text-center">
                                                    <span class="workflow-document-count">
                                                        <%= stage.document_type_count %>
                                                    </span>
                                                </td>


                                                <!-- STATUS -->
                                                <td class="text-center">

                                                    <% if (stage.is_active) { %>

                                                        <span class="workflow-status active">
                                                            Active
                                                        </span>

                                                    <% } else { %>

                                                        <span class="workflow-status inactive">
                                                            Inactive
                                                        </span>

                                                    <% } %>

                                                </td>


                                                <!-- ACTIONS -->
                                                <td class="text-right">

                                                    <div class="workflow-actions">

                                                        <!-- EDIT -->
                                                        <button
                                                            type="button"
                                                            class="btn btn-sm btn-outline-primary"
                                                            data-toggle="modal"
                                                            data-target="#editStageModal<%= stage.id %>"
                                                        >
                                                            Edit
                                                        </button>


                                                        <!-- TOGGLE -->
                                                        <form
                                                            action="/workflow_stages/<%= stage.id %>/toggle"
                                                            method="POST"
                                                            class="m-0"
                                                            onsubmit="return confirm('Are you sure you want to change this stage status?');"
                                                        >

                                                            <input
                                                                type="hidden"
                                                                name="_csrf"
                                                                value="<%= csrfToken %>"
                                                            >

                                                            <button
                                                                type="submit"
                                                                class="btn btn-sm <%= stage.is_active
                                                                    ? 'btn-outline-danger'
                                                                    : 'btn-outline-success' %>"
                                                            >
                                                                <%= stage.is_active
                                                                    ? 'Deactivate'
                                                                    : 'Activate' %>
                                                            </button>

                                                        </form>

                                                    </div>


                                                    <!-- EDIT MODAL -->
                                                    <div
                                                        class="modal fade text-left"
                                                        id="editStageModal<%= stage.id %>"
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
                                                                    action="/workflow_stages/<%= stage.id %>/update"
                                                                    method="POST"
                                                                >

                                                                    <input
                                                                        type="hidden"
                                                                        name="_csrf"
                                                                        value="<%= csrfToken %>"
                                                                    >

                                                                    <div class="modal-header">

                                                                        <h5 class="modal-title font-weight-bold">
                                                                            Edit Workflow Stage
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

                                                                            <label
                                                                                for="editName<%= stage.id %>"
                                                                                class="font-weight-bold"
                                                                            >
                                                                                Stage Name
                                                                            </label>

                                                                            <input
                                                                                type="text"
                                                                                class="form-control workflow-input"
                                                                                id="editName<%= stage.id %>"
                                                                                name="name"
                                                                                maxlength="150"
                                                                                value="<%= stage.name %>"
                                                                                required
                                                                            >

                                                                        </div>


                                                                        <div class="form-group mb-0">

                                                                            <label
                                                                                for="editOrder<%= stage.id %>"
                                                                                class="font-weight-bold"
                                                                            >
                                                                                Position
                                                                            </label>

                                                                            <select
                                                                                class="form-control workflow-input"
                                                                                id="editOrder<%= stage.id %>"
                                                                                name="stageOrder"
                                                                                required
                                                                            >

                                                                                <% for (
                                                                                    let i = 1;
                                                                                    i <= stages.length;
                                                                                    i++
                                                                                ) { %>

                                                                                    <option
                                                                                        value="<%= i %>"
                                                                                        <%= Number(stage.stage_order) === i
                                                                                            ? "selected"
                                                                                            : "" %>
                                                                                    >
                                                                                        Position <%= i %>
                                                                                    </option>

                                                                                <% } %>

                                                                            </select>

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

                                                </td>

                                            </tr>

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




/* =====================================================
   WORKFLOW STAGES CONFIGURATION
===================================================== */

.workflow-info-card {
    display: flex;
    align-items: flex-start;
    gap: 13px;
    padding: 17px 19px;
    border: 1px solid #cfe2ff;
    border-radius: 9px;
    background: #f0f6ff;
}

.workflow-info-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 25px;
    height: 25px;
    border-radius: 50%;
    background: #dbeafe;
    color: #1769c2;
    font-weight: 700;
}

.workflow-info-card strong {
    display: block;
    margin-bottom: 4px;
    color: #24558c;
    font-size: 13px;
}

.workflow-info-card p {
    color: #54708f;
    font-size: 12px;
    line-height: 1.6;
}

.workflow-section-heading h6 {
    color: var(--text-main);
}

.workflow-input {
    height: 42px;
    border: 1px solid #d7e1ee;
    border-radius: 8px;
    font-size: 13px;
}

.workflow-input:focus {
    border-color: #80bdff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.10);
}

.workflow-add-btn {
    height: 42px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
}

.workflow-count {
    padding: 7px 12px;
    border-radius: 7px;
    background: #eff6ff;
    color: #1769c2;
    font-size: 12px;
    font-weight: 600;
}

.workflow-stage-table {
    margin-bottom: 0;
    color: var(--text-main);
    font-size: 13px;
}

.workflow-stage-table thead th {
    padding: 13px 12px;
    border-top: 0;
    border-bottom: 1px solid var(--border);
    background: #f8fafc;
    color: #64748b;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    white-space: nowrap;
}

.workflow-stage-table tbody td {
    padding: 15px 12px;
    border-top: 1px solid #edf1f6;
    vertical-align: middle;
}

.workflow-stage-table tbody tr:hover {
    background: #fafcff;
}

.workflow-position {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 29px;
    height: 29px;
    border-radius: 8px;
    background: #eff6ff;
    color: #1769c2;
    font-weight: 700;
}

.workflow-stage-name {
    color: #25364b;
    font-weight: 600;
}

.workflow-document-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 28px;
    height: 26px;
    padding: 0 8px;
    border-radius: 7px;
    background: #f1f5f9;
    color: #475569;
    font-weight: 600;
}

.workflow-status {
    display: inline-block;
    padding: 5px 10px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: 600;
}

.workflow-status.active {
    background: #e8f7ee;
    color: #21864b;
}

.workflow-status.inactive {
    background: #f1f5f9;
    color: #64748b;
}

.workflow-actions {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 7px;
}

.workflow-actions .btn {
    border-radius: 6px;
    font-size: 11px;
}

.workflow-empty-state {
    padding: 45px 15px;
    text-align: center;
}

.workflow-empty-icon {
    margin-bottom: 12px;
    color: #94a3b8;
    font-size: 35px;
}

.workflow-empty-state strong {
    display: block;
    margin-bottom: 5px;
    color: var(--text-main);
}

.workflow-empty-state p {
    font-size: 12px;
}

@media (max-width: 767px) {
    .workflow-info-card {
        padding: 14px;
    }

    .workflow-actions {
        flex-direction: column;
        align-items: stretch;
    }

    .workflow-actions .btn {
        width: 100%;
    }
}


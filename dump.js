
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Manage Workflow Stages</title>

    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/css/bootstrap.min.css">
    <link rel="stylesheet" href="/style/style.css">
</head>

<body class="bg-light">

<div class="d-flex w-100 upload-page workflow-stage-page" style="min-height: 100vh;">

    <%- include('./partials/sidebar.ejs') %>

    <main class="flex-fill p-5 overflow-auto">
        <div class="container-fluid px-0 upload-container">

            <div class="page-heading">
                <div>
                    <span class="page-eyebrow">WORKFLOW CONFIGURATION</span>
                    <h1 class="page-title">Manage Workflow Stages</h1>
                    <p class="page-subtitle mb-0">
                        Manage the stages used in the document integration workflow.
                    </p>
                </div>

                <div class="page-heading-actions">
                    <a href="/" class="upload-back-link">
                        <span aria-hidden="true">←</span>
                        Back to Dashboard
                    </a>
                </div>
            </div>

            <%- include('./partials/alerts.ejs') %>

            <div class="workflow-info-card mb-4">
                <div class="workflow-info-icon">i</div>
                <div>
                    <strong>Workflow configuration information</strong>
                    <p class="mb-0">
                        Changes to workflow stages only apply to newly created integrations.
                        Existing integrations will retain their original workflow configuration.
                    </p>
                </div>
            </div>

            <!-- ADD STAGE -->
            <div class="card shadow-sm border-0 rounded-lg mb-4">
                <div class="card-body p-4">

                    <div class="workflow-section-heading">
                        <div>
                            <h6 class="font-weight-bold mb-1">Add New Stage</h6>
                            <small class="text-muted">
                                Add a new stage to the integration workflow.
                            </small>
                        </div>
                    </div>

                    <hr>

                    <form action="/workflow_stages" method="POST" id="addStageForm">
                        <input type="hidden" name="_csrf" value="<%= csrfToken %>">

                        <div class="form-row align-items-end">

                            <div class="form-group col-md-7 mb-md-0">
                                <label for="stageName" class="font-weight-bold">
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
                                <label for="stageOrder" class="font-weight-bold">
                                    Position
                                </label>
                                <select
                                    class="form-control workflow-input"
                                    id="stageOrder"
                                    name="stageOrder"
                                    required
                                >
                                    <% for (let i = 1; i <= stages.length + 1; i++) { %>
                                        <option
                                            value="<%= i %>"
                                            <%= i === stages.length + 1 ? "selected" : "" %>
                                        >
                                            Position <%= i %>
                                        </option>
                                    <% } %>
                                </select>
                            </div>

                            <div class="form-group col-md-2 mb-md-0">
                                <button type="submit" class="btn btn-primary workflow-add-btn w-100">
                                    + Add Stage
                                </button>
                            </div>

                        </div>
                    </form>

                </div>
            </div>

            <!-- STAGE TABLE -->
            <div class="integration-table-card">

                <div class="integration-table-topbar">
                    <div>
                        <div class="integration-table-heading">
                            Workflow Stages
                        </div>
                        <div class="integration-table-description">
                            Manage stage names, order, and availability.
                        </div>
                    </div>

                    <span class="workflow-count">
                        <%= stages.length %> stages
                    </span>
                </div>

                <% if (stages.length === 0) { %>

                    <div class="workflow-empty-state">
                        <div class="workflow-empty-icon">⇄</div>
                        <strong>No workflow stages found</strong>
                        <p class="text-muted mb-0">
                            Add your first workflow stage using the form above.
                        </p>
                    </div>

                <% } else { %>

                    <div class="table-responsive integration-table-scroll">
                        <table class="table integration-table api-management-table mb-0">

                            <thead>
                                <tr>
                                    <th class="text-center">Position</th>
                                    <th>Stage Name</th>
                                    <th class="text-center">Document Types</th>
                                    <th class="text-center">Status</th>
                                    <th class="text-center">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                <% stages.forEach(stage => { %>
                                    <tr>

                                        <td class="text-center">
                                            <span class="workflow-position">
                                                <%= stage.stage_order %>
                                            </span>
                                        </td>

                                        <td>
                                            <div class="workflow-stage-name">
                                                <%= stage.name %>
                                            </div>
                                            <small class="text-muted">
                                                Stage ID: <%= stage.id %>
                                            </small>
                                        </td>

                                        <td class="text-center">
                                            <span class="workflow-document-count">
                                                <%= stage.document_type_count %>
                                            </span>
                                        </td>

                                        <td class="text-center">
                                            <% if (stage.is_active) { %>
                                                <span class="workflow-status active">Active</span>
                                            <% } else { %>
                                                <span class="workflow-status inactive">Inactive</span>
                                            <% } %>
                                        </td>

                                        <td class="text-center">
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
                                                    <input type="hidden" name="_csrf" value="<%= csrfToken %>">
                                                    <button type="submit" class="btn btn-sm btn-outline-danger">
                                                        Delete
                                                    </button>
                                                </form>

                                                <form
                                                    action="/workflow_stages/<%= stage.id %>/toggle"
                                                    method="POST"
                                                    class="m-0"
                                                    data-confirm-modal="true"
                                                    data-confirm-title="<%= stage.is_active ? 'Deactivate Workflow Stage' : 'Activate Workflow Stage' %>"
                                                    data-confirm-message="<%= stage.is_active ? 'Are you sure you want to deactivate this workflow stage?' : 'Are you sure you want to activate this workflow stage?' %>"
                                                    data-confirm-detail="<%= stage.is_active ? 'This stage will no longer be available for new workflow configurations.' : 'This stage will become available for new workflow configurations.' %>"
                                                    data-confirm-label="<%= stage.is_active ? 'Deactivate' : 'Activate' %>"
                                                    data-confirm-class="<%= stage.is_active ? 'btn-danger' : 'btn-success' %>"
                                                >
                                                    <input type="hidden" name="_csrf" value="<%= csrfToken %>">
                                                    <button
                                                        type="submit"
                                                        class="btn btn-sm <%= stage.is_active ? 'btn-outline-danger' : 'btn-outline-success' %>"
                                                    >
                                                        <%= stage.is_active ? 'Deactivate' : 'Activate' %>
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
                                                <div class="modal-dialog modal-dialog-centered" role="document">
                                                    <div class="modal-content border-0 shadow">

                                                        <form
                                                            action="/workflow_stages/<%= stage.id %>/update"
                                                            method="POST"
                                                        >
                                                            <input type="hidden" name="_csrf" value="<%= csrfToken %>">

                                                            <div class="modal-header">
                                                                <h5 class="modal-title font-weight-bold">
                                                                    Edit Workflow Stage
                                                                </h5>
                                                                <button type="button" class="close" data-dismiss="modal">
                                                                    <span>&times;</span>
                                                                </button>
                                                            </div>

                                                            <div class="modal-body">
                                                                <div class="form-group">
                                                                    <label for="editName<%= stage.id %>" class="font-weight-bold">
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
                                                                    <label for="editOrder<%= stage.id %>" class="font-weight-bold">
                                                                        Position
                                                                    </label>
                                                                    <select
                                                                        class="form-control workflow-input"
                                                                        id="editOrder<%= stage.id %>"
                                                                        name="stageOrder"
                                                                        required
                                                                    >
                                                                        <% for (let i = 1; i <= stages.length; i++) { %>
                                                                            <option
                                                                                value="<%= i %>"
                                                                                <%= Number(stage.stage_order) === i ? "selected" : "" %>
                                                                            >
                                                                                Position <%= i %>
                                                                            </option>
                                                                        <% } %>
                                                                    </select>
                                                                </div>
                                                            </div>

                                                            <div class="modal-footer">
                                                                <button type="button" class="btn btn-light" data-dismiss="modal">
                                                                    Cancel
                                                                </button>
                                                                <button type="submit" class="btn btn-primary px-4">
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
    </main>
</div>

<%- include('./partials/modal_confirm_action.ejs', {
    modalId: 'modalConfirmWorkflowStage',
    modalTitle: 'Confirm Workflow Action',
    modalMessage: 'Please review this action before continuing.',
    confirmLabel: 'Continue',
    confirmClass: 'btn-primary',
    confirmationType: 'generic'
}) %>

<script src="https://code.jquery.com/jquery-3.4.1.slim.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.0/dist/umd/popper.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/js/bootstrap.min.js"></script>

</body>
</html>








<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Manage Document Types</title>

    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/css/bootstrap.min.css">
    <link rel="stylesheet" href="/style/style.css">
</head>

<body class="bg-light">

<div class="d-flex w-100 upload-page workflow-stage-page" style="min-height: 100vh;">

    <%- include('./partials/sidebar.ejs') %>

    <main class="flex-fill p-5 overflow-auto">
        <div class="container-fluid px-0 upload-container">

            <div class="page-heading">
                <div>
                    <span class="page-eyebrow">WORKFLOW CONFIGURATION</span>
                    <h1 class="page-title">Manage Document Types</h1>
                    <p class="page-subtitle mb-0">
                        Manage document requirements for each integration workflow stage.
                    </p>
                </div>

                <div class="page-heading-actions">
                    <a href="/" class="upload-back-link">
                        <span aria-hidden="true">←</span>
                        Back to Dashboard
                    </a>
                </div>
            </div>

            <%- include('./partials/alerts.ejs') %>

            <div class="workflow-info-card mb-4">
                <div class="workflow-info-icon">i</div>
                <div>
                    <strong>Document configuration information</strong>
                    <p class="mb-0">
                        Changes to document types only apply to newly created integrations.
                        Existing integrations retain their original document configuration.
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
                        <input type="hidden" name="_csrf" value="<%= csrfToken %>">

                        <div class="form-row align-items-end">

                            <div class="form-group col-lg-5">
                                <label for="documentName" class="font-weight-bold">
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

                            <div class="form-group col-lg-4">
                                <label for="stageId" class="font-weight-bold">
                                    Workflow Stage
                                </label>
                                <select
                                    class="form-control workflow-input"
                                    id="stageId"
                                    name="stageId"
                                    required
                                >
                                    <option value="">Select Workflow Stage</option>
                                    <% stages.forEach(stage => { %>
                                        <option value="<%= stage.id %>">
                                            <%= stage.stage_order %>. <%= stage.name %>
                                            <%= stage.is_active ? "" : "(Inactive)" %>
                                        </option>
                                    <% }) %>
                                </select>
                            </div>

                            <div class="form-group col-lg-2">
                                <div class="custom-control custom-checkbox mb-2">
                                    <input
                                        type="checkbox"
                                        class="custom-control-input"
                                        id="isRequired"
                                        name="isRequired"
                                        checked
                                    >
                                    <label class="custom-control-label font-weight-bold" for="isRequired">
                                        Required
                                    </label>
                                </div>
                            </div>

                            <div class="form-group col-lg-1">
                                <button type="submit" class="btn btn-primary btn-block">
                                    Add
                                </button>
                            </div>

                        </div>
                    </form>

                </div>
            </div>

            <!-- DOCUMENT TYPE TABLE -->
            <div class="integration-table-card">

                <div class="integration-table-topbar">
                    <div>
                        <div class="integration-table-heading">
                            Document Type List
                        </div>
                        <div class="integration-table-description">
                            Manage all configured document requirements.
                        </div>
                    </div>

                    <span class="workflow-count">
                        <%= documents.length %> Document Types
                    </span>
                </div>

                <% if (documents.length === 0) { %>

                    <div class="workflow-empty-state">
                        <div class="workflow-empty-icon">▤</div>
                        <strong>No document types found</strong>
                        <p class="text-muted mb-0">
                            Add your first document type using the form above.
                        </p>
                    </div>

                <% } else { %>

                    <div class="table-responsive integration-table-scroll">
                        <table class="table integration-table api-management-table mb-0">

                            <thead>
                                <tr>
                                    <th class="text-center">No.</th>
                                    <th>Document Name</th>
                                    <th>Workflow Stage</th>
                                    <th class="text-center">Requirement</th>
                                    <th class="text-center">Status</th>
                                    <th class="text-center">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                <% documents.forEach((document, index) => { %>
                                    <tr>

                                        <td class="text-center">
                                            <span class="api-row-number">
                                                <%= index + 1 %>
                                            </span>
                                        </td>

                                        <td>
                                            <div>
                                                <%= document.document_name %>
                                            </div>
                                            <small class="text-muted">
                                                ID: <%= document.id %>
                                            </small>
                                        </td>

                                        <td>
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

                                        <td class="text-center">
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

                                        <td class="text-center">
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

                                        <td class="text-center">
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
                                                    <input type="hidden" name="_csrf" value="<%= csrfToken %>">
                                                    <button type="submit" class="btn btn-sm btn-outline-danger">
                                                        Delete
                                                    </button>
                                                </form>

                                                <form
                                                    action="/workflow_document_types/<%= document.id %>/toggle"
                                                    method="POST"
                                                    class="m-0"
                                                    data-confirm-modal="true"
                                                    data-confirm-title="<%= document.is_active ? 'Deactivate Document Type' : 'Activate Document Type' %>"
                                                    data-confirm-message="<%= document.is_active ? 'Are you sure you want to deactivate this document type?' : 'Are you sure you want to activate this document type?' %>"
                                                    data-confirm-detail="<%= document.is_active ? 'This document type will no longer be available for new workflow configurations.' : 'This document type will become available for new workflow configurations.' %>"
                                                    data-confirm-label="<%= document.is_active ? 'Deactivate' : 'Activate' %>"
                                                    data-confirm-class="<%= document.is_active ? 'btn-danger' : 'btn-success' %>"
                                                >
                                                    <input type="hidden" name="_csrf" value="<%= csrfToken %>">
                                                    <button
                                                        type="submit"
                                                        class="btn btn-sm <%= document.is_active ? 'btn-outline-danger' : 'btn-outline-success' %>"
                                                    >
                                                        <%= document.is_active ? "Deactivate" : "Activate" %>
                                                    </button>
                                                </form>

                                            </div>
                                        </td>

                                    </tr>
                                <% }) %>
                            </tbody>

                        </table>
                    </div>

                    <!-- EDIT MODALS -->
                    <% documents.forEach(document => { %>

                        <div
                            class="modal fade"
                            id="editDocumentModal<%= document.id %>"
                            tabindex="-1"
                            role="dialog"
                            aria-hidden="true"
                        >
                            <div class="modal-dialog modal-dialog-centered" role="document">
                                <div class="modal-content border-0 shadow">

                                    <form
                                        action="/workflow_document_types/<%= document.id %>/update"
                                        method="POST"
                                    >
                                        <input type="hidden" name="_csrf" value="<%= csrfToken %>">

                                        <div class="modal-header">
                                            <h5 class="modal-title font-weight-bold">
                                                Edit Document Type
                                            </h5>
                                            <button type="button" class="close" data-dismiss="modal">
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
                                                            <%= Number(document.stage_id) === Number(stage.id) ? "selected" : "" %>
                                                        >
                                                            <%= stage.stage_order %>. <%= stage.name %>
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
                                            <button type="button" class="btn btn-light" data-dismiss="modal">
                                                Cancel
                                            </button>
                                            <button type="submit" class="btn btn-primary px-4">
                                                Save Changes
                                            </button>
                                        </div>

                                    </form>

                                </div>
                            </div>
                        </div>

                    <% }) %>

                <% } %>

            </div>

        </div>
    </main>
</div>

<%- include('./partials/modal_confirm_action.ejs', {
    modalId: 'modalConfirmDocumentType',
    modalTitle: 'Confirm Document Type Action',
    modalMessage: 'Please review this action before continuing.',
    confirmLabel: 'Continue',
    confirmClass: 'btn-primary',
    confirmationType: 'generic'
}) %>

<script src="https://code.jquery.com/jquery-3.4.1.slim.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.0/dist/umd/popper.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/js/bootstrap.min.js"></script>

</body>
</html>







/* =========================================
   WORKFLOW TABLE - MATCH ADD API TABLE
========================================= */

.workflow-stage-page .integration-table-card {
    width: 100%;
}

.workflow-stage-page .integration-table {
    width: 100%;
    min-width: 600px;
    table-layout: fixed;
}

.workflow-stage-page .integration-table thead th,
.workflow-stage-page .integration-table tbody td {
    box-sizing: border-box;
}

.workflow-stage-page .integration-table tbody td:last-child {
    white-space: nowrap;
}

.workflow-stage-page .workflow-actions {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
}

.workflow-stage-page .workflow-actions .btn {
    min-width: 58px;
    margin: 2px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
}

@media (max-width: 576px) {
    .workflow-stage-page .integration-table {
        min-width: 540px;
    }

    .workflow-stage-page .workflow-actions {
        gap: 4px;
    }

    .workflow-stage-page .workflow-actions .btn {
        min-width: 48px;
        padding: 4px 6px;
        font-size: 11px;
    }
}

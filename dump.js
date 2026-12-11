
<%
    const isStage = modalType === "stage";

    const modalId = isStage
        ? `editStageModal${item.id}`
        : `editDocumentModal${item.id}`;

    const formAction = isStage
        ? `/workflow_stages/${item.id}/update`
        : `/workflow_document_types/${item.id}/update`;

    const itemIsActive = item.is_active === true;
%>

<div
    class="modal fade workflow-edit-modal"
    id="<%= modalId %>"
    tabindex="-1"
    role="dialog"
    aria-labelledby="<%= modalId %>Title"
    aria-hidden="true"
>
    <div class="modal-dialog modal-dialog-centered" role="document">
        <div class="modal-content">

            <form action="<%= formAction %>" method="POST">

                <input
                    type="hidden"
                    name="_csrf"
                    value="<%= csrfToken %>"
                >

                <!-- HEADER -->
                <div class="modal-header">

                    <div class="workflow-edit-heading">

                        <div class="workflow-edit-icon">
                            <% if (isStage) { %>
                                <span>ST</span>
                            <% } else { %>
                                <span>DOC</span>
                            <% } %>
                        </div>

                        <div class="workflow-edit-heading-text">
                            <span class="workflow-edit-eyebrow">
                                WORKFLOW CONFIGURATION
                            </span>

                            <h5
                                class="modal-title"
                                id="<%= modalId %>Title"
                            >
                                <%= isStage
                                    ? "Edit Workflow Stage"
                                    : "Edit Document Type"
                                %>
                            </h5>

                            <p>
                                <%= isStage
                                    ? "Update the stage name, position, and availability."
                                    : "Update document information and workflow requirements."
                                %>
                            </p>
                        </div>

                    </div>

                    <button
                        type="button"
                        class="close workflow-edit-close"
                        data-dismiss="modal"
                        aria-label="Close"
                    >
                        <span aria-hidden="true">&times;</span>
                    </button>

                </div>

                <!-- BODY -->
                <div class="modal-body">

                    <% if (isStage) { %>

                        <div class="workflow-edit-section-label">
                            STAGE INFORMATION
                        </div>

                        <div class="form-group workflow-edit-form-group">
                            <label for="editStageName<%= item.id %>">
                                Stage Name
                                <span class="required-mark">*</span>
                            </label>

                            <input
                                type="text"
                                class="form-control workflow-edit-control"
                                id="editStageName<%= item.id %>"
                                name="name"
                                maxlength="150"
                                value="<%= item.name %>"
                                placeholder="Enter stage name"
                                required
                            >

                            <small class="workflow-edit-help">
                                Use a clear name that describes the integration stage.
                            </small>
                        </div>

                        <div class="form-group workflow-edit-form-group">
                            <label for="editStageOrder<%= item.id %>">
                                Stage Position
                                <span class="required-mark">*</span>
                            </label>

                            <select
                                class="form-control workflow-edit-control"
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

                            <small class="workflow-edit-help">
                                Changing the position will reorder the workflow stages.
                            </small>
                        </div>

                    <% } else { %>

                        <div class="workflow-edit-section-label">
                            DOCUMENT INFORMATION
                        </div>

                        <div class="form-group workflow-edit-form-group">
                            <label for="editDocumentName<%= item.id %>">
                                Document Name
                                <span class="required-mark">*</span>
                            </label>

                            <input
                                type="text"
                                class="form-control workflow-edit-control"
                                id="editDocumentName<%= item.id %>"
                                name="documentName"
                                maxlength="255"
                                value="<%= item.document_name %>"
                                placeholder="Enter document name"
                                required
                            >
                        </div>

                        <div class="form-group workflow-edit-form-group">
                            <label for="editDocumentStage<%= item.id %>">
                                Workflow Stage
                                <span class="required-mark">*</span>
                            </label>

                            <select
                                class="form-control workflow-edit-control"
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
                                        <%= stage.is_active ? "" : " (Inactive)" %>
                                    </option>
                                <% }) %>
                            </select>

                            <small class="workflow-edit-help">
                                Select the workflow stage where this document belongs.
                            </small>
                        </div>

                        <!-- REQUIRED DOCUMENT -->
                        <div class="workflow-edit-option-card">

                            <div class="workflow-edit-option-info">
                                <strong>Document Requirement</strong>
                                <small>
                                    Determine whether this document is mandatory.
                                </small>
                            </div>

                            <div class="custom-control custom-checkbox workflow-edit-checkbox">
                                <input
                                    type="checkbox"
                                    class="custom-control-input"
                                    id="editRequired<%= item.id %>"
                                    name="isRequired"
                                    <%= item.is_required ? "checked" : "" %>
                                >

                                <label
                                    class="custom-control-label"
                                    for="editRequired<%= item.id %>"
                                >
                                    Required
                                </label>
                            </div>

                        </div>

                    <% } %>

                    <!-- AVAILABILITY -->
                    <div class="workflow-edit-section-label workflow-edit-status-label">
                        CONFIGURATION STATUS
                    </div>

                    <div class="workflow-edit-status-card">

                        <div class="workflow-edit-status-indicator">
                            <span class="<%= itemIsActive ? 'is-active' : 'is-inactive' %>"></span>
                        </div>

                        <div class="workflow-edit-status-info">
                            <strong>Availability</strong>

                            <small>
                                Enable or disable this configuration for new integrations.
                            </small>
                        </div>

                        <div class="custom-control custom-switch workflow-edit-switch">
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
                                <%= itemIsActive ? "Active" : "Inactive" %>
                            </label>
                        </div>

                    </div>

                    <!-- INFORMATION -->
                    <div class="workflow-edit-notice">
                        <span class="workflow-edit-notice-icon">i</span>

                        <p>
                            Changes will only apply to newly created integrations.
                            Existing integrations will retain their original workflow configuration.
                        </p>
                    </div>

                </div>

                <!-- FOOTER -->
                <div class="modal-footer">

                    <button
                        type="button"
                        class="btn workflow-edit-cancel"
                        data-dismiss="modal"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        class="btn btn-primary workflow-edit-save"
                    >
                        Save Changes
                    </button>

                </div>

            </form>

        </div>
    </div>
</div>







/* =====================================================
   WORKFLOW CONFIGURATION - EDIT MODAL
   Used by:
   - Manage Workflow Stages
   - Manage Document Types
===================================================== */

.workflow-edit-modal {
    padding-right: 0 !important;
}

.workflow-edit-modal .modal-dialog {
    width: calc(100% - 30px);
    max-width: 510px;
    margin: 1.75rem auto;
}

.workflow-edit-modal .modal-content {
    overflow: hidden;
    border: 1px solid #e8edf3;
    border-radius: 13px;
    background: #ffffff;
    box-shadow: 0 18px 55px rgba(23, 32, 51, 0.16);
}


/* HEADER */

.workflow-edit-modal .modal-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 15px;
    padding: 24px 25px 21px;
    border-bottom: 1px solid #edf0f4;
    background: #ffffff;
}

.workflow-edit-heading {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
}

.workflow-edit-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 43px;
    height: 43px;
    flex-shrink: 0;
    border: 1px solid #dceafa;
    border-radius: 10px;
    background: #f0f6fd;
    color: #1769c2;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.3px;
}

.workflow-edit-heading-text {
    min-width: 0;
}

.workflow-edit-eyebrow {
    display: block;
    margin-bottom: 5px;
    color: #94a0af;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.9px;
}

.workflow-edit-modal .modal-title {
    margin: 0;
    color: #26384d;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.35;
}

.workflow-edit-heading-text p {
    margin: 5px 0 0;
    color: #8491a3;
    font-size: 10px;
    line-height: 1.5;
}

.workflow-edit-modal .workflow-edit-close {
    padding: 0;
    color: #94a0af;
    font-size: 25px;
    font-weight: 400;
    line-height: 1;
    opacity: 0.8;
    text-shadow: none;
}

.workflow-edit-modal .workflow-edit-close:hover {
    color: #334155;
    opacity: 1;
}


/* BODY */

.workflow-edit-modal .modal-body {
    padding: 24px 25px 22px;
}

.workflow-edit-section-label {
    margin-bottom: 17px;
    color: #94a0af;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.8px;
}

.workflow-edit-form-group {
    margin-bottom: 20px;
}

.workflow-edit-form-group label {
    display: block;
    margin-bottom: 8px;
    color: #334155;
    font-size: 11px;
    font-weight: 700;
}

.workflow-edit-form-group .required-mark {
    color: #dc5555;
}

.workflow-edit-control {
    height: 42px;
    padding: 9px 12px;
    border: 1px solid #dce3eb;
    border-radius: 7px;
    background-color: #ffffff;
    color: #334155;
    font-size: 11px;
    box-shadow: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.workflow-edit-control:focus {
    border-color: #80b6ed;
    box-shadow: 0 0 0 3px rgba(8, 123, 250, 0.09);
}

.workflow-edit-control::placeholder {
    color: #a5afbd;
}

.workflow-edit-help {
    display: block;
    margin-top: 7px;
    color: #94a0af;
    font-size: 9px;
    line-height: 1.5;
}


/* REQUIRED DOCUMENT OPTION */

.workflow-edit-option-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    margin-top: 3px;
    padding: 14px 15px;
    border: 1px solid #e5eaf1;
    border-radius: 8px;
    background: #fafbfd;
}

.workflow-edit-option-info {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
}

.workflow-edit-option-info strong {
    color: #334155;
    font-size: 11px;
    font-weight: 700;
}

.workflow-edit-option-info small {
    color: #8491a3;
    font-size: 9px;
    line-height: 1.5;
}

.workflow-edit-checkbox {
    flex-shrink: 0;
    padding-left: 1.5rem;
}

.workflow-edit-checkbox .custom-control-label {
    padding-top: 2px;
    color: #475569;
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
}

.workflow-edit-checkbox .custom-control-input:checked
~ .custom-control-label::before {
    border-color: #087bfa;
    background-color: #087bfa;
}


/* AVAILABILITY */

.workflow-edit-status-label {
    margin-top: 25px;
    margin-bottom: 13px;
}

.workflow-edit-status-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 15px;
    border: 1px solid #e5eaf1;
    border-radius: 8px;
    background: #fafbfd;
}

.workflow-edit-status-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    flex-shrink: 0;
    border-radius: 50%;
    background: #edf5ff;
}

.workflow-edit-status-indicator span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
}

.workflow-edit-status-indicator span.is-active {
    background: #27a46a;
    box-shadow: 0 0 0 3px rgba(39, 164, 106, 0.12);
}

.workflow-edit-status-indicator span.is-inactive {
    background: #a0a9b5;
    box-shadow: 0 0 0 3px rgba(160, 169, 181, 0.14);
}

.workflow-edit-status-info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.workflow-edit-status-info strong {
    color: #334155;
    font-size: 11px;
    font-weight: 700;
}

.workflow-edit-status-info small {
    color: #8491a3;
    font-size: 9px;
    line-height: 1.5;
}

.workflow-edit-switch {
    flex-shrink: 0;
    padding-left: 2.25rem;
}

.workflow-edit-switch .custom-control-label {
    padding-top: 2px;
    color: #475569;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
}

.workflow-edit-switch .custom-control-input:checked
~ .custom-control-label::before {
    border-color: #087bfa;
    background-color: #087bfa;
}

.workflow-edit-switch .custom-control-input:focus
~ .custom-control-label::before {
    box-shadow: 0 0 0 3px rgba(8, 123, 250, 0.12);
}


/* INFORMATION NOTICE */

.workflow-edit-notice {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-top: 17px;
    padding: 12px 13px;
    border: 1px solid #e3edf8;
    border-radius: 7px;
    background: #f7faff;
}

.workflow-edit-notice-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 17px;
    height: 17px;
    flex-shrink: 0;
    border: 1px solid #b9d4f0;
    border-radius: 50%;
    color: #2878c7;
    font-size: 10px;
    font-weight: 700;
}

.workflow-edit-notice p {
    margin: 0;
    color: #71849a;
    font-size: 9px;
    line-height: 1.65;
}


/* FOOTER */

.workflow-edit-modal .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 9px;
    padding: 16px 25px;
    border-top: 1px solid #edf0f4;
    background: #ffffff;
}

.workflow-edit-modal .modal-footer .btn {
    min-width: 105px;
    padding: 9px 16px;
    border-radius: 6px;
    font-size: 10px;
    font-weight: 700;
    transition: all 0.2s ease;
}

.workflow-edit-cancel {
    border: 1px solid #dce3eb;
    background: #ffffff;
    color: #64748b;
}

.workflow-edit-cancel:hover {
    border-color: #cbd5e1;
    background: #f8fafc;
    color: #334155;
}

.workflow-edit-save {
    border-color: #087bfa;
    background: #087bfa;
    box-shadow: 0 2px 5px rgba(8, 123, 250, 0.15);
}

.workflow-edit-save:hover {
    border-color: #066bdc;
    background: #066bdc;
    box-shadow: 0 3px 8px rgba(8, 123, 250, 0.2);
}


/* BACKDROP */

.modal-backdrop.show {
    opacity: 0.48;
}


/* RESPONSIVE */

@media (max-width: 576px) {

    .workflow-edit-modal .modal-dialog {
        width: calc(100% - 24px);
        margin: 12px auto;
    }

    .workflow-edit-modal .modal-header {
        padding: 19px 18px;
    }

    .workflow-edit-modal .modal-body {
        padding: 20px 18px;
    }

    .workflow-edit-modal .modal-footer {
        padding: 14px 18px;
    }

    .workflow-edit-heading {
        gap: 11px;
    }

    .workflow-edit-icon {
        width: 38px;
        height: 38px;
        border-radius: 8px;
        font-size: 10px;
    }

    .workflow-edit-modal .modal-title {
        font-size: 15px;
    }

    .workflow-edit-status-card {
        flex-wrap: wrap;
    }

    .workflow-edit-status-info {
        flex-basis: calc(100% - 45px);
    }

    .workflow-edit-switch {
        margin-left: 42px;
    }

    .workflow-edit-option-card {
        align-items: flex-start;
        flex-direction: column;
    }

    .workflow-edit-modal .modal-footer .btn {
        flex: 1;
        min-width: 0;
    }

}

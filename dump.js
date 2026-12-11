
/* =====================================================
   FIX: WORKFLOW STAGES EDIT MODAL
   Specific layout overrides
===================================================== */

/* Modal sizing */
.workflow-stage-page .workflow-edit-modal .modal-dialog {
    width: calc(100% - 30px);
    max-width: 480px;
}

.workflow-stage-page .workflow-edit-modal .modal-content {
    width: 100%;
    overflow: hidden;
}

/* Header */
.workflow-stage-page .workflow-edit-modal .modal-header {
    align-items: flex-start;
    text-align: left;
}

.workflow-stage-page .workflow-edit-modal .workflow-edit-heading {
    align-items: center;
    text-align: left;
}

.workflow-stage-page .workflow-edit-heading-text {
    text-align: left;
    min-width: 0;
}

/* Body */
.workflow-stage-page .workflow-edit-modal .modal-body {
    width: 100%;
    min-width: 0;
    text-align: left;
}

/* Section title */
.workflow-stage-page .workflow-edit-modal .workflow-edit-section-label {
    display: block;
    width: 100%;
    margin-bottom: 16px;
    text-align: left !important;
}

/* Form fields */
.workflow-stage-page .workflow-edit-modal .workflow-edit-form-group {
    display: block;
    width: 100%;
    margin-bottom: 19px;
    text-align: left !important;
}

.workflow-stage-page .workflow-edit-modal .workflow-edit-form-group label {
    display: block;
    width: 100%;
    margin-bottom: 8px;
    text-align: left !important;
}

.workflow-stage-page .workflow-edit-modal .workflow-edit-control {
    display: block;
    width: 100%;
    max-width: 100%;
    text-align: left;
}

.workflow-stage-page .workflow-edit-modal .workflow-edit-help {
    display: block;
    width: 100%;
    margin-top: 7px;
    text-align: left !important;
}

/* Availability */
.workflow-stage-page .workflow-edit-modal .workflow-edit-status-card {
    display: flex;
    align-items: center;
    width: 100%;
    min-width: 0;
    gap: 12px;
    text-align: left;
}

.workflow-stage-page .workflow-edit-modal .workflow-edit-status-info {
    flex: 1 1 auto;
    min-width: 0;
    text-align: left;
}

.workflow-stage-page .workflow-edit-modal .workflow-edit-status-info strong,
.workflow-stage-page .workflow-edit-modal .workflow-edit-status-info small {
    display: block;
    text-align: left;
}

.workflow-stage-page .workflow-edit-modal .workflow-edit-switch {
    flex: 0 0 auto;
    margin-left: auto;
}

/* Notice */
.workflow-stage-page .workflow-edit-modal .workflow-edit-notice {
    display: flex;
    align-items: flex-start;
    width: 100%;
    min-width: 0;
    gap: 10px;
    text-align: left;
}

.workflow-stage-page .workflow-edit-modal .workflow-edit-notice p {
    flex: 1 1 auto;
    min-width: 0;
    margin: 0;
    white-space: normal;
    overflow-wrap: anywhere;
    line-height: 1.6;
    text-align: left;
}

/* Footer */
.workflow-stage-page .workflow-edit-modal .modal-footer {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    width: 100%;
}

/* Responsive */
@media (max-width: 576px) {

    .workflow-stage-page .workflow-edit-modal .modal-dialog {
        width: calc(100% - 24px);
        max-width: 480px;
        margin: 12px auto;
    }

    .workflow-stage-page .workflow-edit-modal .modal-header {
        padding: 19px 18px;
    }

    .workflow-stage-page .workflow-edit-modal .modal-body {
        padding: 20px 18px;
    }

    .workflow-stage-page .workflow-edit-modal .modal-footer {
        padding: 14px 18px;
    }

    .workflow-stage-page .workflow-edit-modal .workflow-edit-status-card {
        flex-wrap: wrap;
    }

    .workflow-stage-page .workflow-edit-modal .workflow-edit-status-info {
        flex-basis: calc(100% - 45px);
    }

    .workflow-stage-page .workflow-edit-modal .workflow-edit-switch {
        margin-left: 42px;
    }
}


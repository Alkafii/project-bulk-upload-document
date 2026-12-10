<div class="table-responsive integration-table-scroll">

    <table class="table integration-table workflow-stage-management-table mb-0">



<div class="table-responsive integration-table-scroll">

    <table class="table integration-table workflow-document-management-table mb-0">

        <thead>
        
        

/* =====================================================
   WORKFLOW MANAGEMENT TABLES
   Shared table appearance with Dashboard and Manage API
===================================================== */

/* Keep the same table appearance across management pages */

.workflow-stage-management-table,
.workflow-document-management-table {
    min-width: 850px;
}

/* Table cell alignment */

.workflow-stage-management-table tbody td,
.workflow-document-management-table tbody td {
    vertical-align: middle;
}

/* First column */

.workflow-stage-management-table th:first-child,
.workflow-stage-management-table td:first-child {
    min-width: 100px;
}

/* Action column */

.workflow-stage-management-table th:last-child,
.workflow-stage-management-table td:last-child,
.workflow-document-management-table th:last-child,
.workflow-document-management-table td:last-child {
    min-width: 180px;
    white-space: nowrap;
}

/* Preserve action button alignment */

.workflow-actions {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 7px;
}

.workflow-actions .btn {
    margin: 0;
}

/* Document type action buttons */

.workflow-document-management-table td:last-child .d-inline-flex {
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 7px;
}

.workflow-document-management-table td:last-child .d-inline-flex .btn {
    margin-right: 0 !important;
}

/* Responsive table */

@media (max-width: 767px) {
    .workflow-stage-management-table,
    .workflow-document-management-table {
        min-width: 850px;
    }
}

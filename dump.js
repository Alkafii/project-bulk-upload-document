
<!-- STAGE LIST -->
<div class="integration-table-card">

    <div class="integration-table-topbar">
        <div>
            <h6 class="integration-table-heading mb-1">
                Workflow Stages
            </h6>

            <p class="integration-table-description mb-0">
                Manage stage names, order, and availability.
            </p>
        </div>

        <small class="table-info-text">
            <%= stages.length %> stages
        </small>
    </div>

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

        <div class="table-responsive integration-table-scroll">

            <!-- PERTAHANKAN TABLE DAN SELURUH ISI TABEL YANG SUDAH ADA DI SINI -->

        </div>

    <% } %>

</div>











<!-- DOCUMENT TYPE LIST -->
<div class="integration-table-card">

    <div class="integration-table-topbar">
        <div>
            <h6 class="integration-table-heading mb-1">
                Document Type List
            </h6>

            <p class="integration-table-description mb-0">
                Manage all configured document requirements.
            </p>
        </div>

        <small class="table-info-text">
            <%= documents.length %> Document Types
        </small>
    </div>

    <% if (documents.length === 0) { %>

        <div class="workflow-empty-state">
            <div class="workflow-empty-icon">
                ▤
            </div>

            <strong>No document types found</strong>

            <p class="text-muted mb-0">
                Add your first document type using
                the form above.
            </p>
        </div>

    <% } else { %>

        <div class="table-responsive integration-table-scroll">

            <!-- PERTAHANKAN TABLE DAN SELURUH ISI TABEL YANG SUDAH ADA DI SINI -->

        </div>

    <% } %>

</div>









<table class="table integration-table management-table api-management-table mb-0">

<table class="table integration-table management-table mb-0">

<table class="table integration-table management-table mb-0">


/* =========================================
   SHARED MANAGEMENT TABLE
   Add API, Workflow Stages, Document Types
========================================= */

.management-table {
    width: 100%;
    min-width: 600px;
    table-layout: fixed;
}

@media (max-width: 576px) {
    .management-table {
        min-width: 540px;
    }
}

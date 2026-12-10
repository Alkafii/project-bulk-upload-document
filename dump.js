SELECT
    i.*,
    u.username AS created_by

FROM upload_document i

LEFT JOIN users u
    ON u.id = i.user_id

WHERE ($1 = 'admin' OR i.user_id = $2)

ORDER BY i.id DESC




data-column-count="<%= isAdmin ? 10 : 9 %>"








/* =========================================
   DASHBOARD TABLE - WORKFLOW LAYOUT
========================================= */

.integration-table {
    width: 100%;
    min-width: 1180px;
    table-layout: auto;
}

/* Nomor */
.integration-table .column-number {
    width: 75px;
    min-width: 75px;
}

/* Partner */
.integration-table .partner-cell {
    min-width: 155px;
}

/* API Name */
.integration-table .api-name {
    min-width: 115px;
}

/* Created By */
.integration-table .creator-label {
    min-width: 90px;
}

/* Date columns */
.integration-table .table-date {
    white-space: nowrap;
}

/* Current Stage */
.integration-table .workflow-stage-cell {
    width: 17%;
    min-width: 175px;
    max-width: 220px;
}

/* Workflow Progress */
.integration-table .workflow-progress-cell {
    width: 21%;
    min-width: 200px;
    max-width: 250px;
}

/* Status */
.integration-table .dashboard-workflow-status {
    min-width: 90px;
    white-space: nowrap;
}

/* Action */
.integration-table .table-view-btn {
    min-width: 65px;
    padding: 7px 10px;
}

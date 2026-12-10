
<td class="workflow-cell">
    ${
        workflowProgress
            ? `
                <div class="dashboard-workflow-summary">
                    <div class="dashboard-workflow-top">
                        <strong>${workflowPercent}%</strong>

                        <span class="dashboard-workflow-status ${workflowStatus.toLowerCase()}">
                            ${workflowStatusLabel}
                        </span>
                    </div>

                    <div
                        class="progress dashboard-progress-track"
                        role="progressbar"
                        aria-valuenow="${workflowPercent}"
                        aria-valuemin="0"
                        aria-valuemax="100"
                    >
                        <div
                            class="progress-bar"
                            style="width: ${workflowPercent}%"
                        ></div>
                    </div>

                    <small class="dashboard-workflow-count">
                        ${workflowProgress.completedRequired}
                        dari
                        ${workflowProgress.totalRequired}
                        dokumen wajib
                    </small>
                </div>
            `
            : `
                <span class="dashboard-workflow-status legacy">
                    No Workflow
                </span>
            `
    }
</td>






<table
    class="table integration-table <%= isAdmin ? 'admin-table' : 'user-table' %> mb-0"
    data-column-count="<%= isAdmin ? 9 : 8 %>"
>


<th>Current Stage</th>
<th>Workflow</th>
<th class="text-center">Action</th>




const columnCount = isAdmin ? 9 : 8;





/* =========================================
   DASHBOARD - COMPACT FULL WIDTH TABLE
========================================= */

.integration-table {
    width: 100%;
    min-width: 0;
    table-layout: fixed;
    border-collapse: collapse;
}

.integration-table-scroll {
    width: 100%;
    overflow-x: hidden;
}

/* Ukuran dan jarak antar kolom */
.integration-table thead th {
    padding: 12px 8px;
    font-size: 9px;
    letter-spacing: 0.3px;
}

.integration-table tbody td {
    padding: 12px 8px;
    font-size: 11px;
    overflow-wrap: anywhere;
    vertical-align: middle;
}

/* Admin: 9 kolom */
.integration-table.admin-table th:nth-child(1),
.integration-table.admin-table td:nth-child(1) {
    width: 6%;
}

.integration-table.admin-table th:nth-child(2),
.integration-table.admin-table td:nth-child(2) {
    width: 14%;
}

.integration-table.admin-table th:nth-child(3),
.integration-table.admin-table td:nth-child(3) {
    width: 10%;
}

.integration-table.admin-table th:nth-child(4),
.integration-table.admin-table td:nth-child(4) {
    width: 10%;
}

.integration-table.admin-table th:nth-child(5),
.integration-table.admin-table td:nth-child(5),
.integration-table.admin-table th:nth-child(6),
.integration-table.admin-table td:nth-child(6) {
    width: 11%;
}

.integration-table.admin-table th:nth-child(7),
.integration-table.admin-table td:nth-child(7) {
    width: 16%;
}

.integration-table.admin-table th:nth-child(8),
.integration-table.admin-table td:nth-child(8) {
    width: 15%;
}

.integration-table.admin-table th:nth-child(9),
.integration-table.admin-table td:nth-child(9) {
    width: 7%;
}

/* User: 8 kolom */
.integration-table.user-table th:nth-child(1),
.integration-table.user-table td:nth-child(1) {
    width: 7%;
}

.integration-table.user-table th:nth-child(2),
.integration-table.user-table td:nth-child(2) {
    width: 16%;
}

.integration-table.user-table th:nth-child(3),
.integration-table.user-table td:nth-child(3) {
    width: 12%;
}

.integration-table.user-table th:nth-child(4),
.integration-table.user-table td:nth-child(4),
.integration-table.user-table th:nth-child(5),
.integration-table.user-table td:nth-child(5) {
    width: 12%;
}

.integration-table.user-table th:nth-child(6),
.integration-table.user-table td:nth-child(6) {
    width: 17%;
}

.integration-table.user-table th:nth-child(7),
.integration-table.user-table td:nth-child(7) {
    width: 16%;
}

.integration-table.user-table th:nth-child(8),
.integration-table.user-table td:nth-child(8) {
    width: 8%;
}

/* Partner dan API */
.integration-table .partner-name {
    max-width: 100%;
    overflow-wrap: anywhere;
}

.integration-table .api-name {
    overflow-wrap: anywhere;
}

/* Current Stage */
.integration-table .workflow-stage-cell {
    min-width: 0;
}

/* Workflow gabungan */
.integration-table .workflow-cell {
    min-width: 0;
}

.dashboard-workflow-summary {
    width: 100%;
}

.dashboard-workflow-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 5px;
    margin-bottom: 7px;
}

.dashboard-workflow-top > strong {
    color: #087bfa;
    font-size: 13px;
    font-weight: 800;
}

.dashboard-workflow-status {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 4px 7px;
    border-radius: 20px;
    font-size: 9px;
    font-weight: 700;
    white-space: nowrap;
}

.dashboard-workflow-status.completed {
    background: #e9f8ef;
    color: #16834a;
}

.dashboard-workflow-status.in_progress {
    background: #eaf3ff;
    color: #087bfa;
}

.dashboard-workflow-status.legacy {
    background: #f1f3f6;
    color: #778397;
}

.dashboard-progress-track {
    width: 100%;
    height: 6px;
    overflow: hidden;
    border-radius: 10px;
    background: #eaf0f7;
}

.dashboard-progress-track .progress-bar {
    border-radius: 10px;
    background: #087bfa;
}

.dashboard-workflow-count {
    display: block;
    margin-top: 6px;
    color: #8995a7;
    font-size: 9px;
    line-height: 1.4;
}

/* Action */
.integration-table .table-view-btn {
    min-width: 0;
    padding: 6px 8px;
    font-size: 10px;
}

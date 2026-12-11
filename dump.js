return res.render("index.ejs", {
    rowsData,
    rowsUserData,
    tableRows,
    successMessage,
    errorMessage,
    isAdmin,
    hasIntegrations: integrations.length > 0
});


<div class="integration-table-card <%= hasIntegrations ? '' : 'is-empty' %>">




<span class="integration-table-hint <%= hasIntegrations ? '' : 'is-empty' %>">
    <span class="integration-status-dot"></span>

    <%= hasIntegrations
        ? "Live records"
        : "No records yet"
    %>
</span>





/* =====================================================
   DASHBOARD - EMPTY INTEGRATION STATE
===================================================== */

/* Empty table card */

.integration-table-card.is-empty {
    overflow: hidden;
}

/* Empty state header */

.integration-table-card.is-empty .integration-table-topbar {
    min-height: 86px;
}

/* Empty record indicator */

.integration-table-hint.is-empty {
    border-color: #e5eaf1;
    background: #f8fafc;
    color: #94a3b8;
}

.integration-table-hint.is-empty .integration-status-dot {
    background: #aab4c2;
    box-shadow: none;
}

/* Empty table row */

.integration-table-card.is-empty .empty-table-row td {
    height: 290px;
    padding: 0 !important;
    vertical-align: middle;
}

.integration-table-card.is-empty .table-empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    width: 100%;
    min-height: 290px;
    padding: 35px 20px;
    text-align: center;
}

/* Empty state icon */

.integration-table-card.is-empty .empty-state-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 54px;
    height: 54px;
    margin: 0 auto 16px;
    border: 1px solid #e2edfc;
    border-radius: 13px;
    background: #f0f6ff;
    color: #087bfa;
    font-size: 23px;
}

/* Empty state title */

.integration-table-card.is-empty .empty-state-title {
    margin: 0;
    color: #334155;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.5;
}

/* Empty state description */

.integration-table-card.is-empty .table-empty-state p {
    max-width: 340px;
    margin: 7px 0 17px;
    color: #94a3b8;
    font-size: 12px;
    line-height: 1.6;
}

/* Empty state button */

.integration-table-card.is-empty .table-empty-state .btn {
    min-height: 35px;
    padding: 8px 15px;
    border: 0;
    border-radius: 7px;
    background: #087bfa;
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    box-shadow: 0 3px 8px rgba(8, 123, 250, 0.13);
    transition: background 0.2s ease, transform 0.2s ease;
}

.integration-table-card.is-empty .table-empty-state .btn:hover {
    background: #066bdc;
    transform: translateY(-1px);
}

/* Empty state footer */

.integration-table-card.is-empty .integration-table-footer {
    min-height: 52px;
    padding: 13px 22px;
}

/* Responsive */

@media (max-width: 768px) {

    .integration-table-card.is-empty .integration-table-topbar {
        align-items: flex-start;
        flex-direction: column;
        gap: 10px;
        padding: 16px 18px;
    }

    .integration-table-card.is-empty .empty-table-row td {
        height: 250px;
    }

    .integration-table-card.is-empty .table-empty-state {
        min-height: 250px;
        padding: 30px 16px;
    }

    .integration-table-card.is-empty .integration-table-footer {
        padding: 12px 16px;
    }

}

@media (max-width: 480px) {

    .integration-table-card.is-empty .empty-state-title {
        font-size: 13px;
    }

    .integration-table-card.is-empty .table-empty-state p {
        max-width: 270px;
        font-size: 11px;
    }

}

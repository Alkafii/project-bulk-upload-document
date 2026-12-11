.integration-table-card.is-empty {



/* =====================================================
   DASHBOARD - COMPACT TABLE EMPTY STATE
===================================================== */

.integration-table-card.is-empty {
    overflow: hidden;
}

/* Empty state table row */

.integration-table-card.is-empty .empty-table-row td {
    height: 185px;
    padding: 0 !important;
    vertical-align: middle;
}

.integration-table-card.is-empty .table-empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    width: 100%;
    min-height: 185px;
    padding: 18px 16px;
    text-align: center;
}

/* Icon */

.integration-table-card.is-empty .empty-state-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    margin: 0 auto 10px;
    border: 1px solid #e2edfc;
    border-radius: 10px;
    background: #f0f6ff;
    color: #087bfa;
    font-size: 19px;
}

/* Title */

.integration-table-card.is-empty .empty-state-title {
    margin: 0;
    color: #334155;
    font-size: 13px;
    font-weight: 700;
    line-height: 1.4;
}

/* Description */

.integration-table-card.is-empty .table-empty-state p {
    max-width: 300px;
    margin: 5px 0 11px;
    color: #94a3b8;
    font-size: 10px;
    line-height: 1.5;
}

/* Upload button */

.integration-table-card.is-empty .table-empty-state .btn {
    min-height: 31px;
    padding: 7px 13px;
    border: 0;
    border-radius: 6px;
    background: #087bfa;
    color: #ffffff;
    font-size: 10px;
    font-weight: 700;
    box-shadow: 0 2px 5px rgba(8, 123, 250, 0.12);
    transition: background 0.2s ease;
}

.integration-table-card.is-empty .table-empty-state .btn:hover {
    background: #066bdc;
}

/* Empty state indicator */

.integration-table-hint.is-empty {
    border-color: #e5eaf1;
    background: #f8fafc;
    color: #94a3b8;
}

.integration-table-hint.is-empty .integration-status-dot {
    background: #aab4c2;
    box-shadow: none;
}

/* Footer */

.integration-table-card.is-empty .integration-table-footer {
    min-height: 45px;
    padding: 11px 20px;
}

/* Responsive */

@media (max-width: 768px) {

    .integration-table-card.is-empty .empty-table-row td {
        height: 165px;
    }

    .integration-table-card.is-empty .table-empty-state {
        min-height: 165px;
        padding: 15px 12px;
    }

    .integration-table-card.is-empty .empty-state-icon {
        width: 38px;
        height: 38px;
        margin-bottom: 8px;
        font-size: 17px;
    }

    .integration-table-card.is-empty .empty-state-title {
        font-size: 12px;
    }

    .integration-table-card.is-empty .table-empty-state p {
        margin: 4px 0 9px;
        font-size: 9px;
    }

}


<!-- STICKY PAGE HEADER -->
<div class="sticky-top bg-light py-3 px-2 mb-4 api-page-header">

    <a href="/" class="font-weight-bold">
        ‹ Back
    </a>

    <h3 class="text-primary font-weight-bold mt-3 mb-4">
        Manage API Name
    </h3>

</div>





/* =========================================
   API TABLE - NO VERTICAL SCROLL
========================================= */

.api-table-scroll {
    position: relative;
    width: 100%;
    max-width: 100%;
    overflow: visible;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    background: #fff;
}

.api-table {
    width: 100%;
    min-width: 0;
    margin-bottom: 0;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
}

.api-table thead th {
    padding: 15px 18px;
    border: 0;
    background: #2563eb;
    color: #fff;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    vertical-align: middle;
}

.api-table tbody td {
    padding: 15px 18px;
    border-top: 1px solid #edf0f4;
    font-size: 14px;
    line-height: 1.5;
    vertical-align: middle;
}

.api-table tbody tr:first-child td {
    border-top: 0;
}

.api-table tbody tr:hover {
    background-color: #f8fafc;
}

/* Nomor */
.api-number-column {
    width: 65px;
    text-align: center;
}

/* API Name */
.api-table thead th:nth-child(2),
.api-table tbody td:nth-child(2) {
    width: auto;
    overflow-wrap: anywhere;
}

/* Action */
.api-action-column {
    width: 160px;
    text-align: center;
}

.api-table tbody td:last-child {
    white-space: nowrap;
    text-align: center;
}

.api-table tbody td:last-child .btn {
    min-width: 55px;
    margin: 2px;
}

.api-table tbody tr[hidden] {
    display: none !important;
}

/* Responsive */
@media (max-width: 576px) {
    .api-table thead th,
    .api-table tbody td {
        padding: 11px 8px;
        font-size: 12px;
    }

    .api-number-column {
        width: 42px;
    }

    .api-action-column {
        width: 125px;
    }

    .api-table tbody td:last-child .btn {
        min-width: 48px;
        padding: 4px 6px;
        font-size: 11px;
    }
}




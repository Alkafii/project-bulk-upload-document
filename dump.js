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







    <%- include('./partials/modal_confirm_action.ejs', {
        modalId: 'modalConfirmDocumentType',
        modalTitle: 'Confirm Document Type Action',
        modalMessage: 'Please review this action before continuing.',
        confirmLabel: 'Continue',
        confirmClass: 'btn-primary',
        confirmationType: 'generic'
    }) %>


    <script src="https://code.jquery.com/jquery-3.4.1.slim.min.js"></script>

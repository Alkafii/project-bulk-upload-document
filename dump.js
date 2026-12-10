<form
    action="/workflow_stages/<%= stage.id %>/toggle"
    method="POST"
    class="m-0"
    data-confirm-modal="true"
    data-confirm-title="<%= stage.is_active ? 'Deactivate Workflow Stage' : 'Activate Workflow Stage' %>"
    data-confirm-message="<%= stage.is_active ? 'Are you sure you want to deactivate this workflow stage?' : 'Are you sure you want to activate this workflow stage?' %>"
    data-confirm-detail="<%= stage.is_active ? 'This stage will no longer be available for new workflow configurations.' : 'This stage will become available for new workflow configurations.' %>"
    data-confirm-label="<%= stage.is_active ? 'Deactivate' : 'Activate' %>"
    data-confirm-class="<%= stage.is_active ? 'btn-danger' : 'btn-success' %>"
>







    <%- include('./partials/modal_confirm_action.ejs', {
        modalId: 'modalConfirmWorkflowStage',
        modalTitle: 'Confirm Workflow Action',
        modalMessage: 'Please review this action before continuing.',
        confirmLabel: 'Continue',
        confirmClass: 'btn-primary',
        confirmationType: 'generic'
    }) %>


    <script src="https://code.jquery.com/jquery-3.4.1.slim.min.js"></script>
    
    
    
    


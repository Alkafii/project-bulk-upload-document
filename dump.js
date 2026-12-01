l
<div
    class="modal fade"
    id="<%= modalId %>"
    tabindex="-1"
    role="dialog"
    aria-labelledby="<%= modalId %>Title"
    aria-hidden="true"
>
    <div class="modal-dialog modal-dialog-centered" role="document">
        <div class="modal-content border-0 shadow">

            <div class="modal-header">
                <h5
                    class="modal-title font-weight-bold"
                    id="<%= modalId %>Title"
                >
                    <%= modalTitle %>
                </h5>

                <button
                    type="button"
                    class="close"
                    data-dismiss="modal"
                    aria-label="Close"
                >
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>

            <div class="modal-body">
                <p class="mb-0 text-muted">
                    <%= modalMessage %>
                </p>
            </div>

            <div class="modal-footer">
                <button
                    type="button"
                    class="btn btn-light"
                    data-dismiss="modal"
                >
                    Cancel
                </button>

                <button
                    type="button"
                    class="btn <%= confirmClass || 'btn-primary' %>"
                    id="<%= modalId %>Confirm"
                >
                    <%= confirmLabel || 'Confirm' %>
                </button>
            </div>

        </div>
    </div>
</div>

<script>
    (() => {
        "use strict";

        const initializeConfirmation = () => {
            const form = document.getElementById("<%= formId %>");
            const modal = $("#<%= modalId %>");
            const confirmButton = document.getElementById(
                "<%= modalId %>Confirm"
            );

            const submitButton = document.getElementById(
                "<%= submitButtonId || '' %>"
            );

            if (!form || !modal.length || !confirmButton) {
                console.error("Confirmation modal initialization failed.");
                return;
            }

            let confirmed = false;

            form.addEventListener("submit", (event) => {

                if (confirmed) {
                    confirmed = false;
                    return;
                }

                // Jangan tampilkan modal jika validasi form sebelumnya gagal.
                if (event.defaultPrevented) {
                    return;
                }

                event.preventDefault();

                modal.modal("show");

            });

            confirmButton.addEventListener("click", () => {

                if (!form.reportValidity()) {
                    return;
                }

                confirmed = true;

                if (submitButton) {
                    submitButton.disabled = true;
                    submitButton.textContent = "Saving...";
                }

                modal.modal("hide");

                if (typeof form.requestSubmit === "function") {
                    form.requestSubmit();
                } else {
                    HTMLFormElement.prototype.submit.call(form);
                }

            });
        };

        if (document.readyState === "loading") {
            document.addEventListener(
                "DOMContentLoaded",
                initializeConfirmation
            );
        } else {
            initializeConfirmation();
        }
    })();
</script>






<button type="submit" class="btn btn-primary px-4">Add</button>







<%- include('./partials/modal_confirm_action.ejs', {
    formId: 'formAddApi',
    modalId: 'modalConfirmAddApi',
    modalTitle: 'Confirm New API Name',
    modalMessage: 'Are you sure you want to register this API Name?',
    confirmLabel: 'Yes, Add API',
    confirmClass: 'btn-primary'
}) %>








<form action="/upload_config" method="POST" id="uploadConfigForm">











<%- include('./partials/modal_confirm_action.ejs', {
    formId: 'uploadConfigForm',
    modalId: 'modalConfirmUploadConfig',
    modalTitle: 'Confirm Upload Configuration',
    modalMessage: 'Are you sure you want to save these upload configuration changes? The new limits and allowed extensions will apply to subsequent uploads.',
    confirmLabel: 'Yes, Save Changes',
    confirmClass: 'btn-primary',
    submitButtonId: 'saveUploadConfig'
}) %>









<script src="https://code.jquery.com/jquery-3.4.1.slim.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.0/dist/umd/popper.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/js/bootstrap.min.js"></script>






saveButton.disabled = true;
saveButton.textContent = "Saving...";



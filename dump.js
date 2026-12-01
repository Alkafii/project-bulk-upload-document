const submitButtonId = "<%= locals.submitButtonId || '' %>";

const submitButton = submitButtonId
    ? document.getElementById(submitButtonId)
    : null;
    
    
    
    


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

            const submitButtonId = "<%= locals.submitButtonId || '' %>";

            const submitButton = submitButtonId
                ? document.getElementById(submitButtonId)
                : null;

            if (!form || !modal.length || !confirmButton) {
                console.error(
                    "Confirmation modal initialization failed."
                );
                return;
            }

            let confirmed = false;

            form.addEventListener("submit", (event) => {

                if (confirmed) {
                    confirmed = false;
                    return;
                }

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



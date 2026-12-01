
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

                <p class="text-muted mb-3">
                    <%= modalMessage %>
                </p>

                <% if (locals.confirmationType === 'api') { %>

                    <div class="border rounded p-3 bg-light">
                        <small class="text-muted d-block mb-1">
                            API Name to be registered
                        </small>

                        <strong
                            id="<%= modalId %>ApiName"
                            class="text-primary"
                        >
                            -
                        </strong>
                    </div>

                <% } else if (locals.confirmationType === 'uploadConfig') { %>

                    <div class="mb-3">
                        <h6 class="font-weight-bold mb-2">
                            Upload Limits
                        </h6>

                        <table class="table table-sm table-bordered mb-0">
                            <thead class="thead-light">
                                <tr>
                                    <th>Setting</th>
                                    <th>Current</th>
                                    <th>New</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>Max MB per File</td>
                                    <td id="<%= modalId %>OldFileMB">-</td>
                                    <td id="<%= modalId %>NewFileMB">-</td>
                                </tr>
                                <tr>
                                    <td>Max Files</td>
                                    <td id="<%= modalId %>OldFiles">-</td>
                                    <td id="<%= modalId %>NewFiles">-</td>
                                </tr>
                                <tr>
                                    <td>Max Total MB</td>
                                    <td id="<%= modalId %>OldTotalMB">-</td>
                                    <td id="<%= modalId %>NewTotalMB">-</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div class="border rounded p-3">
                        <h6 class="font-weight-bold mb-2">
                            Allowed Extensions
                        </h6>

                        <div class="mb-2">
                            <small class="text-muted d-block">
                                Current extensions
                            </small>
                            <div id="<%= modalId %>OldExtensions">
                                -
                            </div>
                        </div>

                        <hr>

                        <div>
                            <small class="text-muted d-block">
                                New extensions
                            </small>
                            <div id="<%= modalId %>NewExtensions">
                                -
                            </div>
                        </div>

                        <hr>

                        <div>
                            <small class="text-muted d-block mb-1">
                                Changes
                            </small>
                            <div id="<%= modalId %>ExtensionChanges">
                                No changes
                            </div>
                        </div>
                    </div>

                <% } %>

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

            const submitButtonId =
                "<%= locals.submitButtonId || '' %>";

            const submitButton = submitButtonId
                ? document.getElementById(submitButtonId)
                : null;

            if (!form || !modal.length || !confirmButton) {
                console.error("Confirmation modal initialization failed.");
                return;
            }

            let confirmed = false;

            const getElement = (suffix) =>
                document.getElementById("<%= modalId %>" + suffix);

            const setText = (suffix, value) => {
                const element = getElement(suffix);

                if (element) {
                    element.textContent = value;
                }
            };

            const updateApiPreview = () => {

                const input = document.getElementById(
                    "<%= locals.apiNameInputId || '' %>"
                );

                setText(
                    "ApiName",
                    input ? input.value.trim() || "-" : "-"
                );

            };

            const updateUploadConfigPreview = () => {

                const fields = [
                    {
                        inputId: "maxFileMB",
                        oldSuffix: "OldFileMB",
                        newSuffix: "NewFileMB"
                    },
                    {
                        inputId: "maxFiles",
                        oldSuffix: "OldFiles",
                        newSuffix: "NewFiles"
                    },
                    {
                        inputId: "maxTotalMB",
                        oldSuffix: "OldTotalMB",
                        newSuffix: "NewTotalMB"
                    }
                ];

                fields.forEach(field => {

                    const input = document.getElementById(field.inputId);

                    if (!input) {
                        return;
                    }

                    setText(
                        field.oldSuffix,
                        input.dataset.currentValue || "-"
                    );

                    setText(
                        field.newSuffix,
                        input.value || "-"
                    );

                });

                const extensions = Array.from(
                    document.querySelectorAll(".extension-checkbox")
                );

                const currentExtensions = extensions
                    .filter(item => item.dataset.currentActive === "true")
                    .map(item => item.dataset.extension);

                const newExtensions = extensions
                    .filter(item => item.checked)
                    .map(item => item.dataset.extension);

                setText(
                    "OldExtensions",
                    currentExtensions.join(", ") || "None"
                );

                setText(
                    "NewExtensions",
                    newExtensions.join(", ") || "None"
                );

                const added = newExtensions.filter(
                    extension => !currentExtensions.includes(extension)
                );

                const removed = currentExtensions.filter(
                    extension => !newExtensions.includes(extension)
                );

                const changes = [];

                if (added.length > 0) {
                    changes.push("Added: " + added.join(", "));
                }

                if (removed.length > 0) {
                    changes.push("Removed: " + removed.join(", "));
                }

                setText(
                    "ExtensionChanges",
                    changes.join(" | ") || "No changes"
                );

            };

            form.addEventListener("submit", event => {

                if (confirmed) {
                    confirmed = false;
                    return;
                }

                if (event.defaultPrevented) {
                    return;
                }

                event.preventDefault();

                <% if (locals.confirmationType === 'api') { %>
                    updateApiPreview();
                <% } else if (locals.confirmationType === 'uploadConfig') { %>
                    updateUploadConfigPreview();
                <% } %>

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










<%- include('./partials/modal_confirm_action.ejs', {
    formId: 'formAddApi',
    modalId: 'modalConfirmAddApi',
    modalTitle: 'Confirm New API Name',
    modalMessage: 'Please review the API Name below before registering it.',
    confirmLabel: 'Yes, Add API',
    confirmClass: 'btn-primary',
    confirmationType: 'api',
    apiNameInputId: 'apiName'
}) %>










value="<%= settings.max_file_mb %>"
data-current-value="<%= settings.max_file_mb %>"







value="<%= settings.max_files %>"
data-current-value="<%= settings.max_files %>"







value="<%= settings.max_total_mb %>"
data-current-value="<%= settings.max_total_mb %>"









data-extension="<%= item.extension.toUpperCase() %>"
data-current-active="<%= item.is_active ? 'true' : 'false' %>"










<input
    type="checkbox"
    class="custom-control-input extension-checkbox"
    id="extension_<%= item.id %>"
    name="allowedExtensions"
    value="<%= item.id %>"
    data-extension="<%= item.extension.toUpperCase() %>"
    data-current-active="<%= item.is_active ? 'true' : 'false' %>"
    <%= item.is_active ? "checked" : "" %>
>









<%- include('./partials/modal_confirm_action.ejs', {
    formId: 'uploadConfigForm',
    modalId: 'modalConfirmUploadConfig',
    modalTitle: 'Confirm Upload Configuration',
    modalMessage: 'Review the current and new upload settings before saving.',
    confirmLabel: 'Yes, Save Changes',
    confirmClass: 'btn-primary',
    confirmationType: 'uploadConfig',
    submitButtonId: 'saveUploadConfig'
}) %>

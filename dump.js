
<div
    class="modal fade"
    id="<%= modalId %>"
    tabindex="-1"
    role="dialog"
    aria-labelledby="<%= modalId %>Title"
    aria-hidden="true"
>
    <div class="modal-dialog modal-dialog-centered" role="document">
        <div class="modal-content border-0 shadow-lg rounded-xl">

            <div class="modal-header border-0 pb-0">
                <h5
                    class="modal-title font-weight-bold text-dark"
                    id="<%= modalId %>Title"
                >
                    <%= modalTitle %>
                </h5>

                <button
                    type="button"
                    class="close"
                    data-dismiss="modal"
                    aria-label="Close"
                    style="outline: none;"
                >
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>

            <div class="modal-body pt-2">

                <p class="text-muted small mb-4" id="<%= modalId %>Message">
                    <%= modalMessage %>
                </p>

                <% if (locals.confirmationType === 'api') { %>

                    <div class="border-0 rounded p-3 bg-light">
                        <small
                            class="text-muted d-block text-uppercase font-weight-bold"
                            style="font-size: 0.7rem; letter-spacing: 0.5px;"
                        >
                            API Name to be registered
                        </small>

                        <strong
                            id="<%= modalId %>ApiName"
                            class="text-primary d-block mt-1 font-weight-semibold"
                        >
                            -
                        </strong>
                    </div>

                <% } else if (locals.confirmationType === 'uploadConfig') { %>

                    <div class="mb-4">
                        <h6 class="font-weight-bold text-dark mb-2">
                            Upload Limits
                        </h6>

                        <div class="table-responsive">
                            <table class="table table-sm table-borderless mb-0" style="font-size: 0.9rem;">
                                <thead>
                                    <tr class="text-muted" style="font-size: 0.8rem; border-bottom: 1px solid #dee2e6;">
                                        <th class="pl-0 font-weight-normal text-uppercase">Setting</th>
                                        <th class="font-weight-normal text-uppercase text-center" style="width: 25%;">Current</th>
                                        <th class="pr-0 font-weight-bold text-uppercase text-center text-primary" style="width: 25%;">New</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    <tr style="border-bottom: 1px solid #f8f9fa;">
                                        <td class="pl-0 py-2 text-secondary">Max MB per File</td>
                                        <td class="text-center py-2 text-muted" id="<%= modalId %>OldFileMB">-</td>
                                        <td class="pr-0 text-center py-2 font-weight-bold text-dark" id="<%= modalId %>NewFileMB">-</td>
                                    </tr>

                                    <tr style="border-bottom: 1px solid #f8f9fa;">
                                        <td class="pl-0 py-2 text-secondary">Max Files</td>
                                        <td class="text-center py-2 text-muted" id="<%= modalId %>OldFiles">-</td>
                                        <td class="pr-0 text-center py-2 font-weight-bold text-dark" id="<%= modalId %>NewFiles">-</td>
                                    </tr>

                                    <tr style="border-bottom: 1px solid #f8f9fa;">
                                        <td class="pl-0 py-2 text-secondary">Max Total MB</td>
                                        <td class="text-center py-2 text-muted" id="<%= modalId %>OldTotalMB">-</td>
                                        <td class="pr-0 text-center py-2 font-weight-bold text-dark" id="<%= modalId %>NewTotalMB">-</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div class="card bg-light border-0 rounded-lg p-3">
                        <h6 class="font-weight-bold text-dark mb-3">
                            Allowed Extensions
                        </h6>

                        <div class="mb-3">
                            <small class="text-muted d-block mb-1">
                                Current extensions
                            </small>

                            <div
                                id="<%= modalId %>OldExtensions"
                                class="text-secondary small"
                            >
                                -
                            </div>
                        </div>

                        <div class="mb-3 pt-2" style="border-top: 1px dashed #e3e6f0;">
                            <small class="text-muted d-block mb-1">
                                New extensions
                            </small>

                            <div
                                id="<%= modalId %>NewExtensions"
                                class="text-dark small font-weight-bold"
                            >
                                -
                            </div>
                        </div>

                        <div class="pt-2" style="border-top: 1px dashed #e3e6f0;">
                            <small class="text-muted d-block mb-1">
                                Changes
                            </small>

                            <div
                                id="<%= modalId %>ExtensionChanges"
                                class="small text-info font-weight-semibold"
                            >
                                No changes
                            </div>
                        </div>
                    </div>

                <% } else if (locals.confirmationType === 'generic') { %>

                    <div class="d-flex align-items-start p-3 rounded bg-light">
                        <i class="fas fa-info-circle text-primary mr-3 mt-1"></i>

                        <div class="small text-secondary" id="<%= modalId %>Detail">
                            Please review this action before continuing.
                        </div>
                    </div>

                <% } %>

            </div>

            <div class="modal-footer border-0 pt-0">

                <button
                    type="button"
                    class="btn btn-link text-muted font-weight-medium"
                    data-dismiss="modal"
                    style="text-decoration: none; font-size: 0.9rem;"
                >
                    Cancel
                </button>

                <button
                    type="button"
                    class="btn <%= confirmClass || 'btn-primary' %> px-4 shadow-sm"
                    id="<%= modalId %>Confirm"
                    style="border-radius: 6px; font-size: 0.9rem;"
                >
                    <%= confirmLabel || 'Save' %>
                </button>

            </div>
        </div>
    </div>
</div>


<script>
    (() => {
        "use strict";

        const confirmationType = "<%= locals.confirmationType || '' %>";
        const modalId = "<%= modalId %>";

        const initializeConfirmation = () => {

            const modal = $("#" + modalId);

            const confirmButton = document.getElementById(
                modalId + "Confirm"
            );

            if (!modal.length || !confirmButton) {
                console.error("Confirmation modal initialization failed.");
                return;
            }

            /*
             * GENERIC CONFIRMATION
             * Digunakan oleh Workflow Stages dan Document Types.
             */
            if (confirmationType === "generic") {

                let pendingForm = null;

                const modalTitle = document.getElementById(
                    modalId + "Title"
                );

                const modalMessage = document.getElementById(
                    modalId + "Message"
                );

                const modalDetail = document.getElementById(
                    modalId + "Detail"
                );

                const defaultConfirmClass = "<%= confirmClass || 'btn-primary' %>";

                const updateModalContent = (form) => {

                    const title =
                        form.dataset.confirmTitle ||
                        "Confirm Action";

                    const message =
                        form.dataset.confirmMessage ||
                        "Are you sure you want to continue?";

                    const detail =
                        form.dataset.confirmDetail || message;

                    const label =
                        form.dataset.confirmLabel ||
                        "Continue";

                    const buttonClass =
                        form.dataset.confirmClass ||
                        defaultConfirmClass;

                    modalTitle.textContent = title;
                    modalMessage.textContent = message;
                    modalDetail.textContent = detail;

                    confirmButton.textContent = label;

                    confirmButton.className =
                        "btn " + buttonClass + " px-4 shadow-sm";

                    confirmButton.disabled = false;
                };

                /*
                 * Event delegation:
                 * Satu listener untuk semua form yang menggunakan
                 * data-confirm-modal="true".
                 */
                document.addEventListener("submit", event => {

                    const form = event.target;

                    if (
                        !(form instanceof HTMLFormElement) ||
                        form.dataset.confirmModal !== "true"
                    ) {
                        return;
                    }

                    if (event.defaultPrevented) {
                        return;
                    }

                    event.preventDefault();

                    pendingForm = form;

                    updateModalContent(form);

                    modal.modal("show");

                });

                /*
                 * Tombol konfirmasi.
                 */
                confirmButton.addEventListener("click", () => {

                    if (!pendingForm) {
                        return;
                    }

                    const form = pendingForm;

                    /*
                     * Form sudah melewati validasi browser
                     * sebelum event submit ditangkap.
                     */
                    pendingForm = null;

                    confirmButton.disabled = true;
                    confirmButton.textContent = "Processing...";

                    modal.modal("hide");

                    /*
                     * Submit langsung agar tidak memunculkan
                     * modal konfirmasi untuk kedua kalinya.
                     */
                    HTMLFormElement.prototype.submit.call(form);

                });

                /*
                 * Reset ketika modal ditutup atau dibatalkan.
                 */
                modal.on("hidden.bs.modal", () => {

                    pendingForm = null;

                    confirmButton.disabled = false;
                    confirmButton.textContent =
                        "<%= confirmLabel || 'Continue' %>";

                    confirmButton.className =
                        "btn " + defaultConfirmClass + " px-4 shadow-sm";

                });

                return;
            }


            /*
             * LEGACY CONFIRMATION
             * Untuk Add API dan Upload Configuration.
             */
            const form = document.getElementById("<%= locals.formId || '' %>");

            const submitButtonId = "<%= locals.submitButtonId || '' %>";

            const submitButton = submitButtonId
                ? document.getElementById(submitButtonId)
                : null;

            if (!form) {
                console.error("Confirmation form not found.");
                return;
            }

            let confirmed = false;

            const getElement = (suffix) =>
                document.getElementById(modalId + suffix);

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

                if (confirmationType === "api") {
                    updateApiPreview();
                } else if (confirmationType === "uploadConfig") {
                    updateUploadConfigPreview();
                }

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


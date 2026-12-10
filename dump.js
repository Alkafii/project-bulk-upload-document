
<template id="documentListItemTemplate">
    <div class="file-row">
        <div class="row align-items-start no-gutters document-row-content">

            <div class="col-12 mb-2">
                <label
                    class="font-weight-bold mb-0 text-dark document-name-label"
                    data-document-label
                >
                    Document #1
                </label>
            </div>

            <div class="col-12 col-md">

                <% if (workflowProgress) { %>
                    <select
                        class="form-control form-control-sm doc-name"
                        data-document-type
                        required
                    >
                        <option value="">-- Select Document Type --</option>

                        <% workflowDocumentTypes.forEach(function(document) { %>
                            <option value="<%= document.id %>">
                                <%= document.name %>
                            </option>
                        <% }); %>
                    </select>
                <% } else { %>
                    <input
                        type="text"
                        class="form-control form-control-sm doc-name"
                        data-legacy-document-name
                        maxlength="255"
                        placeholder="Masukkan nama dokumen"
                        required
                    >
                <% } %>

                <div
                    class="file-name pl-1 mt-1"
                    data-file-info
                ></div>
            </div>

            <div class="col-auto pl-md-4 mt-2 mt-md-0 delete-btn-wrapper">
                <button
                    type="button"
                    class="btn btn-sm btn-outline-danger remove-file"
                    data-remove-document
                >
                    Delete
                </button>
            </div>

        </div>
    </div>
</template>






documentSelect.addEventListener("change", function() {
    item.workflowDocumentId = this.value;

    const selectedOption = this.options[this.selectedIndex];

    item.name = selectedOption
        ? selectedOption.text.trim()
        : "";
});
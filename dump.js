const workflowProgress =
    await getIntegrationWorkflowProgress(id);

const activeStage = workflowProgress.activeStage;

const workflowDocumentTypes = activeStage
    ? activeStage.documents.map(document => ({
        id: document.id,
        name: document.name,
        isRequired: document.isRequired
    }))
    : [];
    
    
    

workflowProgress,
activeStage,
workflowDocumentTypes,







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











function render() {
    list.innerHTML = "";

    added.forEach(function(item, index) {
        const row = documentTemplate.content.cloneNode(true);

        const label = row.querySelector("[data-document-label]");
        const documentSelect = row.querySelector("[data-document-type]");
        const fileInfo = row.querySelector("[data-file-info]");
        const removeButton = row.querySelector("[data-remove-document]");

        label.textContent = "Document #" + (index + 1);

        documentSelect.value = item.workflowDocumentId;

        fileInfo.textContent =
            item.file.name + " · " +
            (item.file.size < 1048576
                ? (item.file.size / 1024).toFixed(1) + " KB"
                : (item.file.size / 1048576).toFixed(2) + " MB");

        documentSelect.addEventListener("change", function() {
            item.workflowDocumentId = this.value;

            const selectedOption = this.options[this.selectedIndex];

            item.name = selectedOption
                ? selectedOption.text.trim()
                : "";
        });

        removeButton.addEventListener("click", function() {
            added.splice(index, 1);
            render();
        });

        list.appendChild(row);
    });

    updateActionButtons();
}









added.push({
    file,
    name: "",
    workflowDocumentId: ""
});








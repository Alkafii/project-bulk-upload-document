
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







const documentSelect = row.querySelector("[data-document-type]");
const legacyDocumentName = row.querySelector("[data-legacy-document-name]");







if (documentSelect) {
    documentSelect.value = item.workflowDocumentId;

    documentSelect.addEventListener("change", function() {
        item.workflowDocumentId = this.value;

        const selectedOption = this.options[this.selectedIndex];

        item.name = selectedOption
            ? selectedOption.text.trim()
            : "";
    });
}

if (legacyDocumentName) {
    legacyDocumentName.value = item.name;

    legacyDocumentName.addEventListener("input", function() {
        item.name = this.value.trim();
    });
}








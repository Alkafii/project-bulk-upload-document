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




data.delete("newLegacyDocumentNames");



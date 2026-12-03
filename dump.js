<link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/bootstrap@4.4.1/dist/css/bootstrap.min.css"
>
<link rel="stylesheet" href="/style/style.css">





drop.addEventListener("click", () => {
    if (!isUploading) {
        input.click();
    }
});

drop.addEventListener("keydown", (event) => {
    if (
        (event.key === "Enter" || event.key === " ") &&
        !isUploading
    ) {
        event.preventDefault();
        input.click();
    }
});

input.addEventListener("change", () => {
    addFiles(input.files);
});








const pageInfo = document.getElementById("reviewPageInfo");
const totalPages = Math.ceil(selected.length / itemsPerPage);

if (pageInfo) {
    pageInfo.textContent = totalPages > 1
        ? `Halaman ${currentModalPage} dari ${totalPages}`
        : `${selected.length} dokumen`;
}






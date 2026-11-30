if (client && transactionStarted) {
    await client.query("ROLLBACK").catch((rollbackError) => {
        console.error("Gagal melakukan rollback:", rollbackError);
    });

    transactionStarted = false;
}

if (folderPath && filesWritten.length > 0) {
    for (const filename of filesWritten) {
        await fs.unlink(path.join(folderPath, filename)).catch((cleanupError) => {
            if (cleanupError.code !== "ENOENT") {
                console.error("Gagal membersihkan file baru:", cleanupError);
            }
        });
    }
}





<form
    id="editForm"
    action="/update_data?id=<%= integration.id %>"
    method="POST"
    enctype="multipart/form-data"
    data-allowed-extensions='<%= JSON.stringify(allowedExtensions.map(ext => ext.slice(1))) %>'
>





const allowed = JSON.parse(form.dataset.allowedExtensions);





const error = new Error(
    `Format file tidak didukung. Gunakan ${ALLOWED_FORMAT_LABEL}.`
);

error.status = 400;

return cb(error);





let statusCode = err.status || 500;










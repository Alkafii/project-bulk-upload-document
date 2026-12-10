
/**
 * POST
 * Menghapus jenis dokumen secara permanen.
 *
 * Penghapusan hanya diperbolehkan jika jenis dokumen
 * belum pernah digunakan oleh snapshot integrasi.
 */
router.post(
    `${PAGE_URL}/:id/delete`,
    checkAdmin,
    async (req, res) => {
        let client;

        try {
            const id = Number(req.params.id);

            if (
                !Number.isSafeInteger(id) ||
                id <= 0
            ) {
                return flashError(
                    req,
                    res,
                    "ID jenis dokumen tidak valid.",
                    PAGE_URL
                );
            }

            client = await db.connect();

            await client.query("BEGIN");

            /*
             * Lock master document type.
             * Mencegah perubahan atau penggunaan baru
             * selama proses pemeriksaan penghapusan.
             */
            const documentResult = await client.query(
                `
                SELECT
                    id,
                    document_name

                FROM workflow_document_types

                WHERE id = $1

                FOR UPDATE
                `,
                [id]
            );

            const document = documentResult.rows[0];

            if (!document) {
                throw new Error(
                    "Jenis dokumen tidak ditemukan."
                );
            }

            /*
             * Periksa apakah document type pernah digunakan
             * sebagai referensi snapshot integrasi.
             */
            const usageResult = await client.query(
                `
                SELECT COUNT(*)::int AS total

                FROM integration_workflow_documents

                WHERE workflow_document_type_id = $1
                `,
                [id]
            );

            const usageCount = usageResult.rows[0].total;

            if (usageCount > 0) {
                throw new Error(
                    `Jenis dokumen "${document.document_name}" tidak dapat dihapus karena sudah digunakan oleh ${usageCount} konfigurasi integrasi. Gunakan Deactivate jika tidak ingin menggunakannya lagi.`
                );
            }

            /*
             * Aman dihapus karena belum digunakan
             * oleh snapshot integrasi.
             */
            await client.query(
                `
                DELETE FROM workflow_document_types

                WHERE id = $1
                `,
                [id]
            );

            await client.query("COMMIT");

            req.flash(
                "success",
                `Jenis dokumen "${document.document_name}" berhasil dihapus.`
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error(
                "POST /workflow_document_types/:id/delete error:",
                err
            );

            return flashError(
                req,
                res,
                err.message || "Gagal menghapus jenis dokumen.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);


export default router;











<form
    action="/workflow_document_types/<%= document.id %>/delete"
    method="POST"
    class="m-0 mr-2"
    data-confirm-modal="true"
    data-confirm-title="Delete Document Type"
    data-confirm-message="Are you sure you want to permanently delete this document type?"
    data-confirm-detail="This action cannot be undone. Deletion is only allowed if this document type has never been used by an integration."
    data-confirm-label="Delete Permanently"
    data-confirm-class="btn-danger"
>

    <input
        type="hidden"
        name="_csrf"
        value="<%= csrfToken %>"
    >

    <button
        type="submit"
        class="btn btn-sm btn-outline-danger"
    >
        Delete
    </button>

</form>

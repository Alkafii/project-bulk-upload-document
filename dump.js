
/**
 * POST: Menghapus tahapan workflow secara permanen.
 *
 * Penghapusan hanya diperbolehkan jika:
 * 1. Tidak memiliki document type.
 * 2. Belum pernah digunakan oleh snapshot integrasi.
 *
 * Setelah dihapus, urutan tahapan akan dirapikan.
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
                    "ID tahapan workflow tidak valid.",
                    PAGE_URL
                );
            }

            client = await db.connect();

            await client.query("BEGIN");

            // 1. Lock stage yang akan dihapus.
            const stageResult = await client.query(
                `
                SELECT
                    id,
                    name,
                    stage_order

                FROM workflow_stages

                WHERE id = $1

                FOR UPDATE
                `,
                [id]
            );

            const stage = stageResult.rows[0];

            if (!stage) {
                throw new Error(
                    "Tahapan workflow tidak ditemukan."
                );
            }

            // 2. Periksa apakah masih memiliki document type.
            const documentResult = await client.query(
                `
                SELECT COUNT(*)::int AS total

                FROM workflow_document_types

                WHERE stage_id = $1
                `,
                [id]
            );

            const documentCount =
                documentResult.rows[0].total;

            if (documentCount > 0) {
                throw new Error(
                    `Tahapan "${stage.name}" tidak dapat dihapus karena masih memiliki ${documentCount} jenis dokumen. Hapus terlebih dahulu jenis dokumen yang belum pernah digunakan.`
                );
            }

            // 3. Periksa apakah stage pernah digunakan.
            const usageResult = await client.query(
                `
                SELECT COUNT(*)::int AS total

                FROM integration_workflow_stages

                WHERE workflow_stage_id = $1
                `,
                [id]
            );

            const usageCount = usageResult.rows[0].total;

            if (usageCount > 0) {
                throw new Error(
                    `Tahapan "${stage.name}" tidak dapat dihapus karena sudah digunakan oleh ${usageCount} konfigurasi integrasi. Gunakan Deactivate jika tidak ingin menggunakannya lagi.`
                );
            }

            // 4. Ambil urutan stage yang tersisa.
            const remainingResult = await client.query(
                `
                SELECT id

                FROM workflow_stages

                WHERE id <> $1

                ORDER BY stage_order ASC

                FOR UPDATE
                `,
                [id]
            );

            const remainingIds = remainingResult.rows.map(
                item => Number(item.id)
            );

            // 5. Hapus stage.
            await client.query(
                `
                DELETE FROM workflow_stages

                WHERE id = $1
                `,
                [id]
            );

            // 6. Rapikan kembali urutan stage.
            await reorderStages(
                client,
                remainingIds
            );

            await client.query("COMMIT");

            req.flash(
                "success",
                `Tahapan "${stage.name}" berhasil dihapus.`
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error(
                "POST /workflow_stages/:id/delete error:",
                err
            );

            return flashError(
                req,
                res,
                err.message || "Gagal menghapus tahapan workflow.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);








<form
    action="/workflow_stages/<%= stage.id %>/delete"
    method="POST"
    class="m-0"
    data-confirm-modal="true"
    data-confirm-title="Delete Workflow Stage"
    data-confirm-message="Are you sure you want to permanently delete this workflow stage?"
    data-confirm-detail="This action cannot be undone. A stage can only be deleted if it has no document types and has never been used by an integration."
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


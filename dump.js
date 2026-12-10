
/**
 * POST:
 * Mengubah nama, tahapan, status wajib/opsional,
 * dan status aktif/nonaktif jenis dokumen.
 */
router.post(
    `${PAGE_URL}/:id/update`,
    checkAdmin,
    async (req, res) => {
        let client;

        try {
            const id = Number(req.params.id);

            const documentName = text(
                req.body.documentName,
                255
            );

            const stageId = Number(req.body.stageId);

            const isRequired =
                req.body.isRequired === "on";

            const isActive =
                req.body.isActive === "true";

            // Validasi ID dan nama dokumen.
            if (
                !Number.isSafeInteger(id) ||
                id <= 0 ||
                !documentName
            ) {
                return flashError(
                    req,
                    res,
                    "Data jenis dokumen tidak valid.",
                    PAGE_URL
                );
            }

            // Validasi tahapan workflow.
            if (
                !Number.isSafeInteger(stageId) ||
                stageId <= 0
            ) {
                return flashError(
                    req,
                    res,
                    "Tahapan workflow tidak valid.",
                    PAGE_URL
                );
            }

            client = await db.connect();

            await client.query("BEGIN");

            // Pastikan jenis dokumen tersedia.
            const documentResult = await client.query(
                `
                SELECT id
                FROM workflow_document_types
                WHERE id = $1
                FOR UPDATE
                `,
                [id]
            );

            if (documentResult.rows.length === 0) {
                throw new Error(
                    "Jenis dokumen tidak ditemukan."
                );
            }

            // Pastikan tahapan tujuan tersedia.
            const stageResult = await client.query(
                `
                SELECT id
                FROM workflow_stages
                WHERE id = $1
                FOR UPDATE
                `,
                [stageId]
            );

            if (stageResult.rows.length === 0) {
                throw new Error(
                    "Tahapan workflow tidak ditemukan."
                );
            }

            // Cegah nama dokumen duplikat
            // pada tahapan yang sama.
            const duplicateResult = await client.query(
                `
                SELECT id
                FROM workflow_document_types
                WHERE stage_id = $1
                  AND LOWER(document_name) = LOWER($2)
                  AND id <> $3
                `,
                [
                    stageId,
                    documentName,
                    id
                ]
            );

            if (duplicateResult.rows.length > 0) {
                throw new Error(
                    "Nama jenis dokumen sudah digunakan pada tahapan tersebut."
                );
            }

            // Simpan seluruh perubahan.
            await client.query(
                `
                UPDATE workflow_document_types
                SET
                    stage_id = $1,
                    document_name = $2,
                    is_required = $3,
                    is_active = $4,
                    updated_at = $5
                WHERE id = $6
                `,
                [
                    stageId,
                    documentName,
                    isRequired,
                    isActive,
                    getWIBTimestamp(),
                    id
                ]
            );

            await client.query("COMMIT");

            req.flash(
                "success",
                "Jenis dokumen berhasil diperbarui."
            );

            return res.redirect(PAGE_URL);

        } catch (err) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error(
                "POST /workflow_document_types/:id/update error:",
                err
            );

            return flashError(
                req,
                res,
                err.message ||
                    "Gagal memperbarui jenis dokumen.",
                PAGE_URL
            );

        } finally {
            client?.release();
        }
    }
);

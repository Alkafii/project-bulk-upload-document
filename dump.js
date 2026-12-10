// Stage aktif terakhir tidak boleh dihapus.
if (stage.is_active) {
    const activeCountResult = await client.query(
        `
        SELECT COUNT(*)::int AS total
        FROM workflow_stages
        WHERE is_active = TRUE
        `
    );

    if (activeCountResult.rows[0].total <= 1) {
        throw new Error(
            "Tahapan aktif terakhir tidak dapat dihapus. Aktifkan tahapan lain terlebih dahulu."
        );
    }
}







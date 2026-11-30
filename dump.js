catch (err) {
    console.error("POST /update_data error:", err);

    let rollbackSucceeded = false;

    // 1. Batalkan transaksi database jika masih berjalan.
    if (client && transactionStarted) {
        try {
            await client.query("ROLLBACK");

            transactionStarted = false;
            rollbackSucceeded = true;

            console.log("Database rollback berhasil.");
        } catch (rollbackError) {
            console.error(
                "Gagal melakukan rollback:",
                rollbackError
            );
        }
    }

    // 2. Hapus file baru hanya setelah rollback berhasil.
    if (rollbackSucceeded && folderPath) {
        for (const filename of filesWritten) {
            try {
                await fs.unlink(
                    path.join(folderPath, filename)
                );

                console.log(
                    `File baru dibersihkan: ${filename}`
                );
            } catch (cleanupError) {
                if (cleanupError.code !== "ENOENT") {
                    console.error(
                        "Gagal membersihkan file baru:",
                        cleanupError
                    );
                }
            }
        }
    }

    // 3. Kirim pesan error kepada user.
    const errorMessage =
        err.message || "Gagal memperbarui dokumen.";

    if (req.get("X-Requested-With") === "XMLHttpRequest") {
        return res.status(400).json({
            success: false,
            message: errorMessage
        });
    }

    return flashError(
        req,
        res,
        errorMessage,
        redirectUrl
    );
}

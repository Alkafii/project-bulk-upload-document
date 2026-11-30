
router.post("/delete", checkAuth, async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    // 1. Ambil ID yang dikirim dari form
    const idQuery = req.body.id;

    if (typeof idQuery !== "string" || !idQuery.trim()) {
      return res.status(400).send("ID tidak valid.");
    }

    // 2. Validasi seluruh ID
    const idStrings = idQuery.split(",");
    const ids = [];

    for (const str of idStrings) {
      const parsedId = Number(str.trim());

      if (!Number.isInteger(parsedId) || parsedId <= 0) {
        return res.status(400).send("ID tidak valid.");
      }

      ids.push(parsedId);
    }

    // Tolak ID duplikat agar jumlah data yang diproses jelas
    if (new Set(ids).size !== ids.length) {
      return res.status(400).send("Terdapat ID yang duplikat.");
    }

    // 3. Mulai transaksi database
    client = await db.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // 4. Ambil data dan kunci baris selama transaksi
    // User hanya bisa mengambil data miliknya.
    // Admin bisa mengambil semua data.
    const result = await client.query(
      `SELECT id, folder_name
       FROM upload_document
       WHERE id = ANY($1::int[])
         AND ($2 = 'admin' OR user_id = $3)
       FOR UPDATE`,
      [
        ids,
        req.session.role,
        req.session.userId
      ]
    );

    // 5. Pastikan seluruh ID ditemukan dan boleh diakses
    if (result.rows.length !== ids.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(403).send(
        "Sebagian data tidak ditemukan atau Anda tidak memiliki akses untuk menghapusnya."
      );
    }

    // Simpan nama folder untuk dihapus setelah COMMIT
    const foldersToDelete = result.rows
      .map(row => row.folder_name)
      .filter(Boolean);

    // 6. Hapus seluruh data dalam satu query
    const deleteResult = await client.query(
      `DELETE FROM upload_document
       WHERE id = ANY($1::int[])
       RETURNING id`,
      [ids]
    );

    // Pastikan seluruh data benar-benar terhapus
    if (deleteResult.rowCount !== ids.length) {
      throw new Error("Jumlah data yang terhapus tidak sesuai.");
    }

    // 7. Simpan perubahan database
    await client.query("COMMIT");
    transactionStarted = false;

    // 8. Hapus folder fisik setelah COMMIT berhasil
    let cleanupFailed = false;

    for (const folderName of foldersToDelete) {
      // Pastikan nama folder tidak mengandung path traversal
      if (
        typeof folderName !== "string" ||
        path.basename(folderName) !== folderName
      ) {
        cleanupFailed = true;

        console.error(
          "Nama folder tidak valid:",
          folderName
        );

        continue;
      }

      const folderPath = path.join(
        STORAGE_ROOT,
        folderName
      );

      try {
        await fs.rm(folderPath, {
          recursive: true,
          force: true
        });
      } catch (cleanupError) {
        cleanupFailed = true;

        console.error(
          `Gagal menghapus folder ${folderName}:`,
          cleanupError
        );
      }
    }

    // 9. Tampilkan notifikasi
    const successMessage = ids.length > 1
      ? `${ids.length} data integrasi berhasil dihapus.`
      : "Data integrasi berhasil dihapus.";

    req.flash("success", successMessage);

    if (cleanupFailed) {
      req.flash(
        "error",
        "Data berhasil dihapus dari database, tetapi sebagian file fisik gagal dibersihkan. Hubungi administrator."
      );
    }

    return res.redirect("/");

  } catch (err) {
    console.error("POST /delete error:", err);

    // 10. Batalkan transaksi jika masih berjalan
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
        transactionStarted = false;

        console.log("Rollback penghapusan berhasil.");
      } catch (rollbackError) {
        console.error(
          "Gagal melakukan rollback penghapusan:",
          rollbackError
        );
      }
    }

    return res.status(500).send(
      "Terjadi kesalahan saat menghapus data integrasi."
    );

  } finally {
    // 11. Selalu lepaskan koneksi database
    client?.release();
  }
});





$checkedBoxes.each(function() {
    const name = $(this).data("name");

    $("<li>")
        .text(name)
        .appendTo($selectedList);
});







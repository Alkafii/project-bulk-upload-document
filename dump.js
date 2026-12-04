router.post(
    "/update_data",
    checkAuth,
    upload.fields([
        { name: "newDocuments" },
        { name: "replacementFiles" }
    ]),
    async (req, res) => {
        const id = Number(req.query.id);
        const redirectUrl = `/update_data?id=${encodeURIComponent(id)}`;

        let client;
        let folderPath;

        let transactionStarted = false;

        const filesWritten = [];
        const filesToDelete = [];

        let deletedCount = 0;

        try {
            // =====================================================
            // 1. VALIDASI ID INTEGRASI
            // =====================================================

            if (!Number.isSafeInteger(id) || id <= 0) {
                return res.status(400).send(
                    "ID integrasi tidak valid."
                );
            }

            // =====================================================
            // 2. VALIDASI AKSES INTEGRASI
            // =====================================================

            const integration = await getIntegration(id, req);

            if (!integration) {
                return res.status(404).send(
                    "Data integrasi tidak ditemukan."
                );
            }

            // =====================================================
            // 3. AMBIL FILE YANG DIKIRIM
            // =====================================================

            const newFiles = req.files?.newDocuments || [];
            const replacementFiles = req.files?.replacementFiles || [];

            const totalFiles = [
                ...newFiles,
                ...replacementFiles
            ];

            const config = req.uploadConfig;

            // =====================================================
            // 4. VALIDASI FILE
            // =====================================================

            for (const file of totalFiles) {
                const extension = path.extname(
                    file.originalname || ""
                ).toLowerCase();

                if (!config.allowedExtensions.includes(extension)) {
                    throw new Error(
                        getUploadMessage("unsupportedExtension", {
                            formats: config.allowedFormatLabel
                        })
                    );
                }
            }

            if (totalFiles.length > config.maxFiles) {
                throw new Error(
                    getUploadMessage("maxFilesExceeded", {
                        maxFiles: config.maxFiles
                    })
                );
            }

            const totalFileSize = totalFiles.reduce(
                (sum, file) => sum + file.size,
                0
            );

            if (totalFileSize > config.maxTotalSize) {
                throw new Error(
                    getUploadMessage("totalSizeExceeded", {
                        maxTotalMB: config.maxTotalMB
                    })
                );
            }

            for (const file of totalFiles) {
                if (file.size > config.maxFileSize) {
                    throw new Error(
                        getUploadMessage("fileTooLarge", {
                            maxMB: config.maxMB
                        })
                    );
                }
            }

            await validateFileSignatures(totalFiles);

            // =====================================================
            // 5. VALIDASI DATA INTEGRASI
            // =====================================================

            const institution = text(
                req.body.institutionName,
                256
            );

            const apiName = text(
                req.body.integrationType,
                128
            );

            if (!institution || !apiName) {
                throw new Error(
                    "Nama mitra dan API Name wajib diisi."
                );
            }

            // =====================================================
            // 6. AMBIL DATA WORKFLOW STAGE AKTIF
            //    Hanya diperlukan jika ada file baru.
            // =====================================================

            let workflowProgress = null;
            let activeStage = null;
            let activeDocumentMap = new Map();

            if (newFiles.length > 0) {
                workflowProgress =
                    await getIntegrationWorkflowProgress(id);

                activeStage = workflowProgress.activeStage;

                if (!activeStage) {
                    throw new Error(
                        "Seluruh tahapan workflow telah selesai. Tidak ada tahapan aktif untuk menerima dokumen baru."
                    );
                }

                activeDocumentMap = new Map(
                    activeStage.documents.map(document => [
                        String(document.id),
                        document
                    ])
                );
            }

            // =====================================================
            // 7. AMBIL ID DOKUMEN YANG DIHAPUS
            // =====================================================

            const deleteIds = ensureArray(
                req.body.deleteDocumentIds
            ).map(Number);

            const replacementIds = ensureArray(
                req.body.replacementDocumentIds
            ).map(Number);

            // =====================================================
            // 8. AMBIL WORKFLOW DOCUMENT ID FILE BARU
            // =====================================================

            const newWorkflowDocumentIds = ensureArray(
                req.body.newWorkflowDocumentIds
            ).map(value => String(value).trim());

            // =====================================================
            // 9. VALIDASI ID PENGHAPUSAN
            // =====================================================

            for (const docId of deleteIds) {
                if (!Number.isSafeInteger(docId) || docId <= 0) {
                    throw new Error(
                        "ID dokumen yang akan dihapus tidak valid."
                    );
                }
            }

            // =====================================================
            // 10. VALIDASI ID PENGGANTIAN
            // =====================================================

            for (const docId of replacementIds) {
                if (!Number.isSafeInteger(docId) || docId <= 0) {
                    throw new Error(
                        "ID dokumen pengganti tidak valid."
                    );
                }
            }

            // =====================================================
            // 11. CEK DUPLIKASI ID
            // =====================================================

            if (new Set(deleteIds).size !== deleteIds.length) {
                throw new Error(
                    "Terdapat ID dokumen penghapusan yang duplikat."
                );
            }

            if (
                new Set(replacementIds).size !==
                replacementIds.length
            ) {
                throw new Error(
                    "Terdapat ID dokumen pengganti yang duplikat."
                );
            }

            // =====================================================
            // 12. CEK KONFLIK HAPUS DAN GANTI
            // =====================================================

            for (const docId of replacementIds) {
                if (deleteIds.includes(docId)) {
                    throw new Error(
                        "Dokumen yang sama tidak bisa dihapus dan diganti sekaligus."
                    );
                }
            }

            // =====================================================
            // 13. VALIDASI JUMLAH FILE PENGGANTI
            // =====================================================

            if (replacementIds.length !== replacementFiles.length) {
                throw new Error(
                    "Jumlah ID dokumen pengganti tidak sesuai dengan jumlah file."
                );
            }

            // =====================================================
            // 14. VALIDASI JUMLAH JENIS DOKUMEN BARU
            // =====================================================

            if (
                newWorkflowDocumentIds.length !==
                newFiles.length
            ) {
                throw new Error(
                    "Jumlah jenis dokumen tidak sesuai dengan jumlah file baru."
                );
            }

            // =====================================================
            // 15. VALIDASI JENIS DOKUMEN TERHADAP ACTIVE STAGE
            // =====================================================

            const selectedDocuments = [];

            for (const documentId of newWorkflowDocumentIds) {
                if (!/^[1-9]\d*$/.test(documentId)) {
                    throw new Error(
                        "ID jenis dokumen tidak valid."
                    );
                }

                const selectedDocument =
                    activeDocumentMap.get(documentId);

                if (!selectedDocument) {
                    throw new Error(
                        "Jenis dokumen tidak valid atau bukan bagian dari tahapan workflow aktif."
                    );
                }

                selectedDocuments.push(selectedDocument);
            }

            // =====================================================
            // 16. CEK PERUBAHAN DATA
            // =====================================================

            const hasMetadataChanges =
                institution !== integration.name ||
                apiName !== integration.api_name;

            const hasDocumentChanges =
                deleteIds.length > 0 ||
                replacementFiles.length > 0 ||
                newFiles.length > 0;

            if (!hasMetadataChanges && !hasDocumentChanges) {
                throw new Error(
                    "Tidak ada perubahan yang perlu disimpan."
                );
            }

            // =====================================================
            // 17. SIAPKAN FOLDER STORAGE
            // =====================================================

            folderPath = path.resolve(
                STORAGE_ROOT,
                integration.folder_name
            );

            const relativeFolder = path.relative(
                STORAGE_ROOT,
                folderPath
            );

            if (
                !relativeFolder ||
                relativeFolder.startsWith("..") ||
                path.isAbsolute(relativeFolder)
            ) {
                throw new Error(
                    "Lokasi penyimpanan dokumen tidak valid."
                );
            }

            await fs.mkdir(folderPath, {
                recursive: true
            });

            // =====================================================
            // 18. MULAI TRANSAKSI DATABASE
            // =====================================================

            client = await db.connect();

            await client.query("BEGIN");

            transactionStarted = true;

            // =====================================================
            // 19. UPDATE INFORMASI INTEGRASI
            // =====================================================

            await client.query(
                `
                UPDATE upload_document
                SET
                    name = $1,
                    api_name = $2,
                    updated_at = $3
                WHERE id = $4
                `,
                [
                    institution,
                    apiName,
                    getWIBTimestamp(),
                    id
                ]
            );

            // =====================================================
            // 20. HAPUS DOKUMEN YANG DIPILIH
            // =====================================================

            if (deleteIds.length > 0) {
                const deleted = await client.query(
                    `
                    DELETE FROM uploaded_documents
                    WHERE upload_document_id = $1
                      AND id = ANY($2::int[])
                    RETURNING stored_filename
                    `,
                    [
                        id,
                        deleteIds
                    ]
                );

                if (deleted.rows.length !== deleteIds.length) {
                    throw new Error(
                        "Sebagian dokumen yang akan dihapus tidak ditemukan."
                    );
                }

                deletedCount = deleted.rows.length;

                filesToDelete.push(
                    ...deleted.rows.map(
                        row => row.stored_filename
                    )
                );
            }

            // =====================================================
            // 21. GANTI FILE DOKUMEN
            // =====================================================

            for (let i = 0; i < replacementFiles.length; i++) {
                const docId = replacementIds[i];

                const old = await client.query(
                    `
                    SELECT stored_filename
                    FROM uploaded_documents
                    WHERE id = $1
                      AND upload_document_id = $2
                    FOR UPDATE
                    `,
                    [
                        docId,
                        id
                    ]
                );

                if (!old.rows[0]) {
                    throw new Error(
                        "Dokumen yang akan diganti tidak ditemukan."
                    );
                }

                const metadata = await writeUploadedFile(
                    replacementFiles[i],
                    folderPath
                );

                filesWritten.push(metadata.stored_filename);

                await client.query(
                    `
                    UPDATE uploaded_documents
                    SET
                        original_filename = $1,
                        stored_filename = $2,
                        mime_type = $3,
                        file_size = $4,
                        created_at = $5
                    WHERE id = $6
                      AND upload_document_id = $7
                    `,
                    [
                        metadata.original_filename,
                        metadata.stored_filename,
                        metadata.mime_type,
                        metadata.file_size,
                        getWIBTimestamp(),
                        docId,
                        id
                    ]
                );

                filesToDelete.push(
                    old.rows[0].stored_filename
                );
            }

            // =====================================================
            // 22. SIMPAN FILE BARU
            // =====================================================

            for (let i = 0; i < newFiles.length; i++) {
                const metadata = await writeUploadedFile(
                    newFiles[i],
                    folderPath
                );

                filesWritten.push(metadata.stored_filename);

                const selectedDocument =
                    selectedDocuments[i];

                await insertDocument(
                    client,
                    id,
                    metadata,
                    selectedDocument.name,
                    selectedDocument.id
                );
            }

            // =====================================================
            // 23. COMMIT TRANSAKSI
            // =====================================================

            await client.query("COMMIT");

            transactionStarted = false;

            // =====================================================
            // 24. HAPUS FILE FISIK LAMA
            //    Dilakukan setelah database berhasil COMMIT.
            // =====================================================

            for (const filename of filesToDelete) {
                if (
                    !filename ||
                    path.basename(filename) !== filename
                ) {
                    console.error(
                        "Nama file lama tidak valid:",
                        filename
                    );

                    continue;
                }

                await fs.unlink(
                    path.join(folderPath, filename)
                ).catch(err => {
                    if (err.code !== "ENOENT") {
                        console.error(
                            "Gagal membersihkan file lama:",
                            err
                        );
                    }
                });
            }

            // =====================================================
            // 25. NOTIFIKASI BERHASIL
            // =====================================================

            let successMessage =
                "Perubahan dokumen berhasil disimpan.";

            if (deletedCount > 0 && newFiles.length === 0) {
                successMessage =
                    `${deletedCount} dokumen berhasil dihapus.`;
            } else if (
                deletedCount > 0 &&
                newFiles.length > 0
            ) {
                successMessage =
                    `${deletedCount} dokumen berhasil dihapus dan ${newFiles.length} dokumen baru berhasil diunggah.`;
            } else if (newFiles.length > 0) {
                successMessage =
                    `${newFiles.length} dokumen baru berhasil diunggah.`;
            } else if (replacementFiles.length > 0) {
                successMessage =
                    `${replacementFiles.length} dokumen berhasil diganti.`;
            }

            req.flash("success", successMessage);

            // =====================================================
            // 26. SIMPAN SESSION DAN REDIRECT
            // =====================================================

            return req.session.save(function (err) {
                if (err) {
                    console.error(
                        "Gagal menyimpan session:",
                        err
                    );

                    return res.status(500).json({
                        success: false,
                        message:
                            "Perubahan berhasil disimpan, tetapi notifikasi gagal disimpan."
                    });
                }

                return res.status(200).json({
                    success: true,
                    redirectUrl: `/read_data?id=${id}`
                });
            });

        } catch (err) {
            console.error(
                "POST /update_data error:",
                err
            );

            // =====================================================
            // 27. ROLLBACK DATABASE
            // =====================================================

            let rollbackSucceeded = false;

            if (client && transactionStarted) {
                try {
                    await client.query("ROLLBACK");

                    transactionStarted = false;
                    rollbackSucceeded = true;

                } catch (rollbackError) {
                    console.error(
                        "Gagal melakukan rollback:",
                        rollbackError
                    );
                }
            }

            // =====================================================
            // 28. BERSIHKAN FILE BARU JIKA TRANSAKSI GAGAL
            // =====================================================

            if (rollbackSucceeded && folderPath) {
                for (const filename of filesWritten) {
                    try {
                        await fs.unlink(
                            path.join(folderPath, filename)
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

            // =====================================================
            // 29. KIRIM PESAN ERROR
            // =====================================================

            const errorMessage =
                err.message ||
                "Gagal memperbarui dokumen.";

            if (
                req.get("X-Requested-With") ===
                "XMLHttpRequest"
            ) {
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

        } finally {
            // =====================================================
            // 30. BERSIHKAN FILE TEMPORARY
            // =====================================================

            await cleanupTemporaryFiles([
                ...(req.files?.newDocuments || []),
                ...(req.files?.replacementFiles || [])
            ]);

            // =====================================================
            // 31. RELEASE DATABASE CLIENT
            // =====================================================

            client?.release();
        }
    }
);
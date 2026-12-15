import "dotenv/config";
import db from "../config/database.js";
import bcrypt from "bcrypt";

async function seedDatabase() {
    try {
        await db.query(`
            INSERT OR IGNORE INTO upload_config (
                id,
                max_file_mb,
                max_files,
                max_total_mb
            )
            VALUES (1, 3, 20, 60)
        `);

        const extensions = [
            {
                extension: ".pdf",
                mimeTypes: ["application/pdf"]
            },
            {
                extension: ".docx",
                mimeTypes: [
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                ]
            },
            {
                extension: ".xlsx",
                mimeTypes: [
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                ]
            }
        ];

        for (const item of extensions) {
            await db.query(
                `INSERT OR IGNORE INTO upload_allowed_extensions (
                    extension,
                    mime_types,
                    is_active
                )
                VALUES ($1, $2, 1)`,
                [
                    item.extension,
                    JSON.stringify(item.mimeTypes)
                ]
            );
        }

        const apiNames = [
            "Virtual Account",
            "QRIS",
            "Inquiry Balance",
            "Overbooking",
            "Inquiry Account",
            "Block/Unblock"
        ];

        for (const apiName of apiNames) {
            await db.query(
                `INSERT OR IGNORE INTO api_name (api_name)
                 VALUES ($1)`,
                [apiName]
            );
        }

        const workflow = [
            {
                name: "Initials Integration",
                documents: [
                    "Form Pendaftaran API",
                    "Memo Bisnis",
                    "BRD"
                ]
            },
            {
                name: "SIT",
                documents: ["Outline SIT", "Form Deployment"]
            },
            {
                name: "UAT",
                documents: ["BA UAT"]
            },
            {
                name: "ASPI Verification",
                documents: [
                    "Surat Permohonan Integrasi",
                    "Uji Devsite",
                    "Uji Fungsi"
                ]
            },
            {
                name: "Migrasi Production",
                documents: ["Memo Migrasi", "Surat Rekomendasi ASPI"]
            }
        ];

        for (let index = 0; index < workflow.length; index++) {
            const stage = workflow[index];

            await db.query(
                `INSERT OR IGNORE INTO workflow_stages (name, stage_order)
                 VALUES ($1, $2)`,
                [stage.name, index + 1]
            );

            const stageRow = (
                await db.query(
                    `SELECT id FROM workflow_stages WHERE name = $1`,
                    [stage.name]
                )
            ).rows[0];

            for (const documentName of stage.documents) {
                await db.query(
                    `INSERT OR IGNORE INTO workflow_document_types (
                        stage_id,
                        document_name,
                        is_required
                    )
                    VALUES ($1, $2, 1)`,
                    [stageRow.id, documentName]
                );
            }
        }

        const adminUsername =
            process.env.ADMIN_USERNAME || "admin";

        const adminPassword =
            process.env.ADMIN_PASSWORD;

        if (adminPassword) {
            const existingAdmin = await db.query(
                `SELECT id
                 FROM users
                 WHERE username = $1`,
                [adminUsername]
            );

            if (existingAdmin.rows.length === 0) {
                const hashedPassword = await bcrypt.hash(
                    adminPassword,
                    12
                );

                await db.query(
                    `INSERT INTO users (
                        username,
                        password,
                        role
                    )
                    VALUES ($1, $2, 'admin')`,
                    [
                        adminUsername,
                        hashedPassword
                    ]
                );

                console.log("Admin awal berhasil dibuat.");
            } else {
                console.log("Admin sudah tersedia, tidak diubah.");
            }
        } else {
            console.log(
                "ADMIN_PASSWORD belum diatur. Akun admin dilewati."
            );
        }

        const tables = [
            "users",
            "api_name",
            "upload_allowed_extensions",
            "upload_config",
            "workflow_stages",
            "workflow_document_types",
            "upload_document",
            "uploaded_documents",
            "user_sessions"
        ];

        console.log("\nHasil seeding database:");

        for (const table of tables) {
            const result = await db.query(
                `SELECT COUNT(*) AS total FROM ${table}`
            );

            console.log(
                `${table}: ${result.rows[0].total} record`
            );
        }

        console.log("\nSeeding selesai.");

    } catch (error) {
        console.error("Seeding gagal:", error);
        process.exitCode = 1;

    } finally {
        await db.end();
    }
}

seedDatabase();
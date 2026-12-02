
import "dotenv/config";

import pg from "pg";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const { Pool } = pg;

// ========================================================
// 1. KONFIGURASI DATABASE
// ========================================================

const sqlitePath = path.resolve(
    process.cwd(),
    process.env.SQLITE_PATH || "./data/bulk_upload_dev.db"
);

const schemaPath = path.resolve(
    process.cwd(),
    "database/schema.sqlite.sql"
);

if (!fs.existsSync(schemaPath)) {
    throw new Error("Schema SQLite tidak ditemukan.");
}

const pgPool = new Pool({
    host: process.env.PG_SOURCE_HOST || process.env.DB_HOST,
    port: Number(
        process.env.PG_SOURCE_PORT || process.env.DB_PORT
    ) || 5432,
    database:
        process.env.PG_SOURCE_DATABASE || process.env.DB_DATABASE,
    user:
        process.env.PG_SOURCE_USER || process.env.DB_USER,
    password:
        process.env.PG_SOURCE_PASSWORD || process.env.DB_PASSWORD
});

fs.mkdirSync(path.dirname(sqlitePath), {
    recursive: true
});

const sqlite = new Database(sqlitePath, {
    timeout: 10000
});

sqlite.pragma("foreign_keys = ON");
sqlite.pragma("busy_timeout = 10000");
sqlite.pragma("journal_mode = WAL");

// ========================================================
// 2. DAFTAR TABEL YANG DIMIGRASIKAN
// ========================================================

const tableNames = [
    "users",
    "api_name",
    "upload_config",
    "upload_allowed_extensions",
    "upload_document",
    "uploaded_documents"
];

// Session tidak dimigrasikan karena bersifat sementara.

// ========================================================
// 3. FUNGSI BANTU
// ========================================================


function convertRow(table, row) {
    const converted = {};

    for (const [column, value] of Object.entries(row)) {
        // PostgreSQL DATE / TIMESTAMP / TIMESTAMPTZ
        if (value instanceof Date) {
            converted[column] = value.toISOString();
        }

        // PostgreSQL ARRAY, misalnya mime_types
        else if (Array.isArray(value)) {
            converted[column] = JSON.stringify(value);
        }

        // PostgreSQL BOOLEAN menjadi SQLite INTEGER
        else if (typeof value === "boolean") {
            converted[column] = value ? 1 : 0;
        }

        // Buffer harus tetap menjadi Buffer
        else if (Buffer.isBuffer(value)) {
            converted[column] = value;
        }

        // Objek JSON menjadi string JSON
        else if (value !== null && typeof value === "object") {
            converted[column] = JSON.stringify(value);
        }

        else {
            converted[column] = value;
        }
    }

    return converted;
}

function insertRows(table, rows) {
    if (rows.length === 0) return;

    const columns = Object.keys(rows[0]);

    const columnSQL = columns
        .map(column => `"${column}"`)
        .join(", ");

    const placeholders = columns
        .map(() => "?")
        .join(", ");

    const statement = sqlite.prepare(
        `INSERT INTO "${table}" (${columnSQL})
         VALUES (${placeholders})`
    );

    for (const row of rows) {
        const converted = convertRow(table, row);

        statement.run(
            ...columns.map(column => converted[column] ?? null)
        );
    }
}

// ========================================================
// 4. PROSES MIGRASI
// ========================================================

async function migrate() {
    try {
        console.log("==================================");
        console.log("POSTGRESQL TO SQLITE MIGRATION");
        console.log("==================================");

        console.log("\nMenguji koneksi PostgreSQL...");

        await pgPool.query("SELECT 1");

        console.log("PostgreSQL berhasil terhubung.");

        console.log("\nMemeriksa schema SQLite...");

        sqlite.exec(
            fs.readFileSync(schemaPath, "utf8")
        );

        // ------------------------------------
        // Pastikan database tujuan kosong
        // ------------------------------------

        for (const table of tableNames) {
            const result = sqlite.prepare(
                `SELECT COUNT(*) AS total FROM "${table}"`
            ).get();

            if (result.total > 0) {
                throw new Error(
                    `Tabel ${table} sudah berisi ${result.total} data. ` +
                    "Migrasi dibatalkan agar data tidak tertimpa."
                );
            }
        }

        console.log("Database SQLite tujuan masih kosong.");

        // ------------------------------------
        // Ambil seluruh data PostgreSQL
        // ------------------------------------

        const sourceData = {};

        for (const table of tableNames) {
            console.log(`Mengambil data ${table}...`);

            const result = await pgPool.query(
                `SELECT * FROM "${table}" ORDER BY id ASC`
            );

            sourceData[table] = result.rows;
        }

        // ------------------------------------
        // Periksa relasi sebelum insert
        // ------------------------------------

        const userIds = new Set(
            sourceData.users.map(row => Number(row.id))
        );

        const integrationIds = new Set(
            sourceData.upload_document.map(
                row => Number(row.id)
            )
        );

        for (const row of sourceData.upload_document) {
            if (
                row.user_id !== null &&
                !userIds.has(Number(row.user_id))
            ) {
                throw new Error(
                    `User ID ${row.user_id} tidak ditemukan.`
                );
            }
        }

        for (const row of sourceData.uploaded_documents) {
            if (
                !integrationIds.has(
                    Number(row.upload_document_id)
                )
            ) {
                throw new Error(
                    `Integrasi ID ${row.upload_document_id} ` +
                    "tidak ditemukan."
                );
            }
        }

        // ------------------------------------
        // Insert menggunakan satu transaksi
        // ------------------------------------

        const insertTransaction = sqlite.transaction(() => {
            for (const table of tableNames) {
                console.log(`Memindahkan ${table}...`);

                insertRows(
                    table,
                    sourceData[table]
                );
            }
        });

        insertTransaction();

        // ------------------------------------
        // Verifikasi jumlah data
        // ------------------------------------

        console.log("\n==================================");
        console.log("VERIFIKASI HASIL MIGRASI");
        console.log("==================================");

        let migrationValid = true;

        for (const table of tableNames) {
            const sourceCount = sourceData[table].length;

            const destinationCount = sqlite.prepare(
                `SELECT COUNT(*) AS total FROM "${table}"`
            ).get().total;

            const valid = sourceCount === destinationCount;

            console.log(
                `${table}: PostgreSQL=${sourceCount}, ` +
                `SQLite=${destinationCount} ` +
                (valid ? "OK" : "GAGAL")
            );

            if (!valid) {
                migrationValid = false;
            }
        }

        const foreignKeyErrors = sqlite.pragma(
            "foreign_key_check"
        );

        if (foreignKeyErrors.length > 0) {
            migrationValid = false;

            console.error(
                "Foreign key errors:",
                foreignKeyErrors
            );
        }

        if (!migrationValid) {
            throw new Error(
                "Verifikasi migrasi gagal."
            );
        }

        console.log("\nMIGRASI BERHASIL.");
        console.log(
            "Database SQLite:",
            sqlitePath
        );

    } catch (error) {
        console.error("\n==================================");
        console.error("MIGRASI GAGAL");
        console.error("==================================");

        console.error("Pesan:", error.message);
        console.error("Kode:", error.code || "-");
        console.error("Stack:", error.stack || "-");

        process.exitCode = 1;

    } finally {
        sqlite.close();
        await pgPool.end();
    }
}

migrate();

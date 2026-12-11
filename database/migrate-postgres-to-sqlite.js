import "dotenv/config";

import pg from "pg";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const { Pool } = pg;

// PostgreSQL TIMESTAMP WITHOUT TIME ZONE menyimpan waktu lokal aplikasi (WIB).
// Jangan ubah nilainya menjadi Date karena dapat menggeser jam berdasarkan timezone OS.
pg.types.setTypeParser(1114, value => value);

const sqlitePath = path.resolve(
    process.cwd(),
    process.env.SQLITE_PATH || "./data/bulk_upload_dev.db"
);

const schemaPath = path.resolve(
    process.cwd(),
    "database/schema.sqlite.sql"
);

if (!fs.existsSync(schemaPath)) {
    throw new Error(`Schema SQLite tidak ditemukan: ${schemaPath}`);
}

const pgPool = new Pool({
    host: process.env.PG_SOURCE_HOST || process.env.DB_HOST,
    port: Number(process.env.PG_SOURCE_PORT || process.env.DB_PORT) || 5432,
    database: process.env.PG_SOURCE_DATABASE || process.env.DB_DATABASE,
    user: process.env.PG_SOURCE_USER || process.env.DB_USER,
    password: process.env.PG_SOURCE_PASSWORD || process.env.DB_PASSWORD,
    options: "-c timezone=Asia/Jakarta",
    max: 3,
    connectionTimeoutMillis: 10000
});

fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });

const sqlite = new Database(sqlitePath, { timeout: 10000 });
let pgClient = null;
let sourceTransactionOpen = false;
sqlite.pragma("foreign_keys = ON");
sqlite.pragma("busy_timeout = 10000");
sqlite.pragma("journal_mode = WAL");

// Urutan mengikuti ketergantungan foreign key.
// Seluruh tabel aplikasi dan tabel session ikut disalin.
const tableNames = [
    "users",
    "api_name",
    "upload_config",
    "upload_allowed_extensions",
    "workflow_stages",
    "workflow_document_types",
    "upload_document",
    "integration_workflow_stages",
    "integration_workflow_documents",
    "uploaded_documents",
    "user_sessions"
];

function quoteIdentifier(identifier) {
    return `"${String(identifier).replaceAll('"', '""')}"`;
}

function convertRow(row) {
    const converted = {};

    for (const [column, value] of Object.entries(row)) {
        if (value instanceof Date) {
            converted[column] = value.toISOString();
        } else if (Array.isArray(value)) {
            converted[column] = JSON.stringify(value);
        } else if (typeof value === "boolean") {
            converted[column] = value ? 1 : 0;
        } else if (Buffer.isBuffer(value)) {
            converted[column] = value;
        } else if (value !== null && typeof value === "object") {
            converted[column] = JSON.stringify(value);
        } else {
            converted[column] = value;
        }
    }

    return converted;
}

function getPrimaryKeyColumns(table) {
    const columns = sqlite.pragma(
        `table_info(${quoteIdentifier(table)})`
    );

    return columns
        .filter(column => column.pk > 0)
        .sort((a, b) => a.pk - b.pk)
        .map(column => column.name);
}

async function validateTableColumns(table) {
    const sourceResult = await pgClient.query(
        `SELECT column_name
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = $1
         ORDER BY ordinal_position`,
        [table]
    );

    if (sourceResult.rows.length === 0) {
        throw new Error(
            `Tabel PostgreSQL public.${table} tidak ditemukan.`
        );
    }

    const sourceColumns = sourceResult.rows.map(row => row.column_name);
    const destinationColumns = sqlite.pragma(
        `table_info(${quoteIdentifier(table)})`
    ).map(column => column.name);

    const missingInSQLite = sourceColumns.filter(
        column => !destinationColumns.includes(column)
    );
    const extraInSQLite = destinationColumns.filter(
        column => !sourceColumns.includes(column)
    );

    if (missingInSQLite.length || extraInSQLite.length) {
        throw new Error(
            `Kolom tabel ${table} tidak identik. ` +
            `Tidak ada di SQLite: [${missingInSQLite.join(", ")}]. ` +
            `Hanya ada di SQLite: [${extraInSQLite.join(", ")}].`
        );
    }
}

function insertRows(table, rows) {
    if (rows.length === 0) return;

    const columns = Object.keys(rows[0]);
    const columnSQL = columns.map(quoteIdentifier).join(", ");
    const placeholders = columns.map(() => "?").join(", ");

    const statement = sqlite.prepare(
        `INSERT INTO ${quoteIdentifier(table)}
         (${columnSQL}) VALUES (${placeholders})`
    );

    for (const sourceRow of rows) {
        const row = convertRow(sourceRow);

        statement.run(
            ...columns.map(column =>
                row[column] === undefined ? null : row[column]
            )
        );
    }
}

async function migrate() {
    try {
        console.log("==========================================");
        console.log("POSTGRESQL -> SQLITE DATA CLONE");
        console.log("==========================================");
        console.log("SQLite tujuan:", sqlitePath);

        console.log("\n1. Menguji koneksi PostgreSQL...");
        pgClient = await pgPool.connect();
        await pgClient.query("SELECT 1");
        await pgClient.query(
            "BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"
        );
        sourceTransactionOpen = true;
        console.log("Koneksi PostgreSQL berhasil. Snapshot sumber dikunci konsisten.");

        const sourceTablesResult = await pgClient.query(
            `SELECT table_name
             FROM information_schema.tables
             WHERE table_schema = 'public'
               AND table_type = 'BASE TABLE'
             ORDER BY table_name`
        );

        const sourceTableNames = sourceTablesResult.rows.map(row => row.table_name);
        const missingFromClone = sourceTableNames.filter(
            table => !tableNames.includes(table)
        );
        const missingFromPostgres = tableNames.filter(
            table => !sourceTableNames.includes(table)
        );

        if (missingFromClone.length || missingFromPostgres.length) {
            throw new Error(
                "Daftar tabel PostgreSQL dan daftar tabel migrasi belum cocok. " +
                `Belum dimasukkan ke migrasi: [${missingFromClone.join(", ")}]. ` +
                `Tidak ditemukan di PostgreSQL: [${missingFromPostgres.join(", ")}].`
            );
        }

        console.log("\n2. Membuat/memeriksa struktur SQLite...");
        sqlite.exec(fs.readFileSync(schemaPath, "utf8"));

        // Tolak database tujuan yang sudah berisi data agar tidak terjadi
        // penggabungan atau penimpaan data tanpa sengaja.
        for (const table of tableNames) {
            const count = sqlite.prepare(
                `SELECT COUNT(*) AS total FROM ${quoteIdentifier(table)}`
            ).get().total;

            if (count > 0) {
                throw new Error(
                    `Migrasi dibatalkan: tabel SQLite ${table} sudah berisi ${count} baris. ` +
                    "Gunakan file SQLite tujuan yang kosong atau backup lalu kosongkan database tujuan terlebih dahulu."
                );
            }
        }

        console.log("\n3. Memvalidasi daftar kolom...");
        for (const table of tableNames) {
            await validateTableColumns(table);
            console.log(`- ${table}: kolom cocok`);
        }

        console.log("\n4. Mengambil data PostgreSQL...");
        const sourceData = {};

        for (const table of tableNames) {
            const primaryKeys = getPrimaryKeyColumns(table);

            if (primaryKeys.length === 0) {
                throw new Error(
                    `Tabel ${table} tidak memiliki primary key di schema SQLite.`
                );
            }

            const orderBy = primaryKeys.map(quoteIdentifier).join(", ");
            const result = await pgClient.query(
                `SELECT * FROM public.${quoteIdentifier(table)} ORDER BY ${orderBy}`
            );

            sourceData[table] = result.rows;
            console.log(`- ${table}: ${result.rows.length} baris`);
        }

        console.log("\n5. Menyalin data dan memverifikasi SQLite...");
        // Copy dan verifikasi berada dalam satu transaksi agar kegagalan
        // apa pun mengembalikan database tujuan ke kondisi kosong.
        const copyAndVerifyTransaction = sqlite.transaction(() => {
            for (const table of tableNames) {
                insertRows(table, sourceData[table]);
            }

            const counts = [];

            for (const table of tableNames) {
                const sourceCount = sourceData[table].length;
                const sqliteCount = sqlite.prepare(
                    `SELECT COUNT(*) AS total FROM ${quoteIdentifier(table)}`
                ).get().total;

                if (sourceCount !== sqliteCount) {
                    throw new Error(
                        `Jumlah baris tabel ${table} berbeda: PostgreSQL=${sourceCount}, SQLite=${sqliteCount}.`
                    );
                }

                counts.push({ table, sourceCount, sqliteCount });
            }

            const foreignKeyErrors = sqlite.pragma("foreign_key_check");

            if (foreignKeyErrors.length > 0) {
                throw new Error(
                    "Pemeriksaan foreign key gagal: " +
                    JSON.stringify(foreignKeyErrors)
                );
            }

            return counts;
        });

        const verificationCounts = copyAndVerifyTransaction();

        for (const item of verificationCounts) {
            console.log(
                `- ${item.table}: PostgreSQL=${item.sourceCount}, SQLite=${item.sqliteCount} OK`
            );
        }

        await pgClient.query("COMMIT");
        sourceTransactionOpen = false;

        console.log("\n==========================================");
        console.log("CLONE BERHASIL");
        console.log("==========================================");
        console.log("Semua tabel memiliki kolom yang cocok.");
        console.log("Jumlah baris setiap tabel cocok.");
        console.log("Tidak ditemukan pelanggaran foreign key.");
        console.log("Database SQLite:", sqlitePath);

    } catch (error) {
        console.error("\n==========================================");
        console.error("CLONE GAGAL");
        console.error("==========================================");
        console.error(error.message);
        process.exitCode = 1;

    } finally {
        if (sourceTransactionOpen && pgClient) {
            try {
                await pgClient.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Gagal rollback snapshot PostgreSQL:", rollbackError.message);
            }
        }
        if (pgClient) pgClient.release();
        if (sqlite.open) sqlite.close();
        await pgPool.end();
    }
}

migrate();

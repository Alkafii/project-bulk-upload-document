
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const databasePath = path.resolve(
    process.cwd(),
    process.env.SQLITE_PATH || "./data/bulk_upload_dev.db"
);

const schemaPath = path.resolve(
    process.cwd(),
    "database/schema.sqlite.sql"
);

fs.mkdirSync(path.dirname(databasePath), {
    recursive: true
});

if (!fs.existsSync(schemaPath)) {
    throw new Error(
        `Schema SQLite tidak ditemukan: ${schemaPath}`
    );
}

// Membuka database utama.
const mainConnection = new Database(databasePath, {
    timeout: 5000
});

// Konfigurasi koneksi SQLite.
function configureConnection(connection) {
    connection.pragma("foreign_keys = ON");
    connection.pragma("busy_timeout = 5000");
}

// Aktifkan konfigurasi koneksi.
configureConnection(mainConnection);

// WAL membantu proses pembacaan dan penulisan berjalan
// lebih baik secara bersamaan.
mainConnection.pragma("journal_mode = WAL");

// Membuat tabel apabila belum tersedia.
mainConnection.exec(
    fs.readFileSync(schemaPath, "utf8")
);

// Menerjemahkan parameter PostgreSQL ke SQLite.
function normalizeQuery(sql, params = []) {
    const values = [];

    let query = sql
        .replace(/FOR\s+UPDATE/gi, "")
        .replace(
            /=\s*ANY\s*\(\s*\$(\d+)::(?:int|integer|bigint)\[\]\s*\)/gi,
            (_, index) => {
                const array = params[Number(index) - 1];

                if (!Array.isArray(array)) {
                    throw new Error(
                        `Parameter $${index} harus berupa array.`
                    );
                }

                if (array.length === 0) {
                    return "IN (NULL)";
                }

                values.push(...array);

                return `IN (${array.map(() => "?").join(", ")})`;
            }
        );

    // Hapus PostgreSQL type casting.
    query = query.replace(
        /::(?:int|integer|bigint|smallint|text|boolean)\b/gi,
        ""
    );

    // Mengubah parameter $1, $2, dan seterusnya
    // menjadi parameter SQLite (?).
    query = query.replace(/\$(\d+)/g, (_, index) => {
        const value = params[Number(index) - 1];

        values.push(
            typeof value === "boolean"
                ? Number(value)
                : value
        );

        return "?";
    });

    // SQLite tidak menggunakan FOR UPDATE.
    // BEGIN dibuat IMMEDIATE agar transaksi penulisan
    // memperoleh lock sebelum melakukan perubahan.
    query = query.replace(
        /^\s*BEGIN\s*;?\s*$/i,
        "BEGIN IMMEDIATE"
    );

    return {
        query,
        values
    };
}

// Menjalankan query dan mengembalikan format
// hasil yang menyerupai node-postgres.
async function executeQuery(connection, sql, params = []) {
    const normalized = normalizeQuery(sql, params);

    const statement = connection.prepare(
        normalized.query
    );

    if (statement.reader) {
        const rows = statement.all(...normalized.values);

        return {
            rows,
            rowCount: rows.length
        };
    }

    const result = statement.run(
        ...normalized.values
    );

    return {
        rows: [],
        rowCount: result.changes,
        lastInsertRowid: result.lastInsertRowid
    };
}

// Koneksi utama untuk query biasa.
const db = {
    query(sql, params = []) {
        return executeQuery(
            mainConnection,
            sql,
            params
        ).catch((error) => {
            if (
                error.code === "SQLITE_CONSTRAINT_UNIQUE" ||
                error.code === "SQLITE_CONSTRAINT_PRIMARYKEY"
            ) {
                error.code = "23505";
            }

            throw error;
        });
    },

    // Setiap transaksi memperoleh koneksi sendiri.
    async connect() {
        const connection = new Database(databasePath, {
            timeout: 5000
        });

        configureConnection(connection);

        return {
            query(sql, params = []) {
                return executeQuery(
                    connection,
                    sql,
                    params
                ).catch((error) => {
                    if (
                        error.code === "SQLITE_CONSTRAINT_UNIQUE" ||
                        error.code === "SQLITE_CONSTRAINT_PRIMARYKEY"
                    ) {
                        error.code = "23505";
                    }

                    throw error;
                });
            },

            release() {
                if (connection.open) {
                    connection.close();
                }
            }
        };
    },

    async end() {
        if (mainConnection.open) {
            mainConnection.close();
        }
    }
};

export default db;








import "dotenv/config";

const databaseClient = (
    process.env.DB_CLIENT || "postgres"
).toLowerCase();

let db;

if (databaseClient === "sqlite") {
    const sqliteModule = await import("./sqliteDatabase.js");

    db = sqliteModule.default;

} else if (databaseClient === "postgres") {
    const { default: pg } = await import("pg");

    db = new pg.Pool({
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: process.env.DB_DATABASE,
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT) || 5432
    });

} else {
    throw new Error(
        `DB_CLIENT tidak dikenal: ${databaseClient}. Gunakan sqlite atau postgres.`
    );
}

console.log(
    `Database menggunakan: ${databaseClient.toUpperCase()}`
);

export default db;








DB_CLIENT=sqlite
SQLITE_PATH=./data/bulk_upload_dev.db


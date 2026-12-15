import "dotenv/config";
import fs from "node:fs";

const databaseClient = (
    process.env.DB_CLIENT || "postgres"
).toLowerCase();

let db;

if (databaseClient === "sqlite") {
    const sqliteModule = await import("./sqliteDatabase.js");

    db = sqliteModule.default;

} else if (databaseClient === "postgres") {
    const requiredEnv = [
        "DB_HOST",
        "DB_DATABASE",
        "DB_USER",
        "DB_PASSWORD"
    ];

    for (const key of requiredEnv) {
        if (!process.env[key]) {
            throw new Error(
                `Environment variable ${key} belum diatur.`
            );
        }
    }

    const { default: pg } = await import("pg");

    // Kolom "timestamp without time zone" berisi waktu WIB (lihat
    // getWIBTimestamp dan opsi timezone di bawah). Tanpa parser ini, driver
    // menganggapnya waktu lokal proses Node, sehingga jam di tampilan bergeser
    // bila server tidak berzona Asia/Jakarta. Kembalikan teks apa adanya agar
    // sama dengan mode SQLite; formatWIBDateTime membacanya sebagai WIB.
    pg.types.setTypeParser(1114, (value) => value);

    // Managed PostgreSQL hosting may require TLS/SSL.
    // Keep certificate verification enabled by default.
    const sslEnabled = process.env.DB_SSL === "true";
    let ssl;

    if (sslEnabled) {
        const sslOptions = {
            rejectUnauthorized:
                process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false"
        };

        // Some providers (including managed PostgreSQL services)
        // supply a CA certificate that should be used for verification.
        if (process.env.DB_SSL_CA_PATH) {
            sslOptions.ca = fs.readFileSync(
                process.env.DB_SSL_CA_PATH,
                "utf8"
            );
        }

        ssl = sslOptions;
    }

    db = new pg.Pool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 5432,
        database: process.env.DB_DATABASE,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,

        ...(sslEnabled ? { ssl } : {}),

        options: "-c timezone=Asia/Jakarta",

        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000
    });

    db.on("error", (error) => {
        console.error("PostgreSQL pool error:", error);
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

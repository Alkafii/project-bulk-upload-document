// ======================================================== SQLite ==============================================================
// import "dotenv/config";

// const databaseClient = (
//     process.env.DB_CLIENT || "postgres"
// ).toLowerCase();

// let db;

// if (databaseClient === "sqlite") {
//     const sqliteModule = await import("./sqliteDatabase.js");

//     db = sqliteModule.default;

// } else if (databaseClient === "postgres") {
//     const { default: pg } = await import("pg");

//     db = new pg.Pool({
//         user: process.env.DB_USER,
//         host: process.env.DB_HOST,
//         database: process.env.DB_DATABASE,
//         password: process.env.DB_PASSWORD,
//         port: Number(process.env.DB_PORT) || 5432,
//         options: "-c timezone=Asia/Jakarta"
//     });

// } else {
//     throw new Error(
//         `DB_CLIENT tidak dikenal: ${databaseClient}. Gunakan sqlite atau postgres.`
//     );
// }

// console.log(
//     `Database menggunakan: ${databaseClient.toUpperCase()}`
// );

// export default db;

// ===================================================== PostgreSQL =============================================================

import "dotenv/config";
import pg from "pg";

// Simpan TIMESTAMP WITHOUT TIME ZONE sebagai string.
// Kolom aplikasi ini berisi waktu dinding WIB; mengubahnya menjadi Date
// dapat menggeser jam ketika zona waktu OS server bukan Asia/Jakarta.
pg.types.setTypeParser(1114, value => value);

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

const db = new pg.Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,

    options: "-c timezone=Asia/Jakarta",

    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
});

db.on("error", (error) => {
    console.error("PostgreSQL pool error:", error);
});

console.log("Database menggunakan: POSTGRESQL");

export default db;
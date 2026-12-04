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

db = new pg.Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5432,
    options: "-c timezone=Asia/Jakarta"
});

export default db;
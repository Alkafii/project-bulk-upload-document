import "dotenv/config";

const databaseClient = (
    process.env.DB_CLIENT || "postgres"
).trim().toLowerCase();

let db;

if (databaseClient === "sqlite") {
    const { default: sqlite } = await import("./sqliteDatabase.js");
    db = sqlite;

} else if (databaseClient === "postgres" || databaseClient === "postgresql") {
    const { default: pg } = await import("pg");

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
                `Environment variable ${key} belum diatur untuk PostgreSQL.`
            );
        }
    }

    db = new pg.Pool({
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

} else {
    throw new Error(
        `DB_CLIENT tidak dikenal: ${databaseClient}. Gunakan sqlite atau postgres.`
    );
}

console.log(
    `Database menggunakan: ${databaseClient === "sqlite" ? "SQLITE" : "POSTGRESQL"}`
);

export default db;

import "dotenv/config";
import pg from "pg";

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







NODE_ENV=development
PORT=3000

# PostgreSQL
DB_CLIENT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=bulk_upload_document
DB_USER=postgres
DB_PASSWORD=password_postgresql_kamu

# Session
SESSION_SECRET=secret-random-minimal-32-karakter










NODE_ENV=development
PORT=3000

# Database: PostgreSQL
DB_CLIENT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=bulk_upload_document
DB_USER=postgres
DB_PASSWORD=

# Session
SESSION_SECRET=ganti-dengan-random-secret-minimal-32-karakter




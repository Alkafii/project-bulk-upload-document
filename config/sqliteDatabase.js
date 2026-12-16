import Database from "./sqliteDriver.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const databasePath = path.resolve(
    process.cwd(),
    process.env.SQLITE_PATH || "./data/bulk_upload_dev.db"
);

const projectRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    ".."
);

const schemaPath = path.join(
    projectRoot,
    "database",
    "schema.sqlite.sql"
);

fs.mkdirSync(path.dirname(databasePath), {
    recursive: true
});

if (!fs.existsSync(schemaPath)) {
    throw new Error(
        `Schema SQLite tidak ditemukan: ${schemaPath}`
    );
}

const mainConnection = new Database(databasePath, {
    timeout: 5000
});

function configureConnection(connection) {
    connection.pragma("foreign_keys = ON");
    connection.pragma("busy_timeout = 5000");
}

configureConnection(mainConnection);

mainConnection.pragma("journal_mode = WAL");

mainConnection.exec(
    fs.readFileSync(schemaPath, "utf8")
);

const workflowSchemaPath = path.join(
    projectRoot,
    "database",
    "schema.workflow.sqlite.sql"
);

if (!fs.existsSync(workflowSchemaPath)) {
    throw new Error(
        `Schema workflow SQLite tidak ditemukan: ${workflowSchemaPath}`
    );
}

mainConnection.exec(
    fs.readFileSync(workflowSchemaPath, "utf8")
);

// Database SQLite lama belum punya kolom ini, dan CREATE TABLE IF NOT EXISTS
// tidak menambahkannya.
const uploadedDocumentColumns = mainConnection
    .pragma("table_info(uploaded_documents)")
    .map(column => column.name);

if (!uploadedDocumentColumns.includes("workflow_document_id")) {
    mainConnection.exec(`
        ALTER TABLE uploaded_documents
        ADD COLUMN workflow_document_id INTEGER
            REFERENCES integration_workflow_documents(id)
            ON DELETE SET NULL
    `);
}

mainConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_uploaded_documents_workflow_document
        ON uploaded_documents(workflow_document_id)
`);


function normalizeQuery(sql, params = []) {
    const values = [];

    const normalizeValue = (value) => {
        if (typeof value === "boolean") {
            return Number(value);
        }

        return value;
    };

    let query = sql.replace(/FOR\s+UPDATE/gi, "");

    const parameterPattern =
        /=\s*ANY\s*\(\s*\$(\d+)::(?:int|integer|bigint)\[\]\s*\)|\$(\d+)/gi;

    query = query.replace(
        parameterPattern,
        (match, arrayIndex, parameterIndex) => {
            if (arrayIndex !== undefined) {
                const array = params[Number(arrayIndex) - 1];

                if (!Array.isArray(array)) {
                    throw new Error(
                        `Parameter $${arrayIndex} harus berupa array.`
                    );
                }

                if (array.length === 0) {
                    return "IN (NULL)";
                }

                values.push(...array.map(normalizeValue));

                return `IN (${array.map(() => "?").join(", ")})`;
            }

            const value = params[Number(parameterIndex) - 1];

            values.push(normalizeValue(value));

            return "?";
        }
    );

    query = query.replace(
        /::(?:int|integer|bigint|smallint|text|boolean)\b/gi,
        ""
    );

    query = query.replace(
        /^\s*BEGIN\s*;?\s*$/i,
        "BEGIN IMMEDIATE"
    );

    return {
        query,
        values
    };
}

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
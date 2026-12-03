const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function getWIBTimestamp() {
    return new Date(Date.now() + WIB_OFFSET_MS)
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");
}

function formatWIBDateTime(value) {
    if (!value) return "-";

    let date;

    if (value instanceof Date) {
        date = value;
    } else {
        const timestamp = String(value);

        // Timestamp tanpa zona waktu dianggap sebagai WIB.
        const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp);

        date = new Date(
            hasTimezone
                ? timestamp
                : `${timestamp.replace(" ", "T")}+07:00`
        );
    }

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("id-ID", {
        timeZone: "Asia/Jakarta"
    });
}

export {
    getWIBTimestamp,
    formatWIBDateTime
};






import { getWIBTimestamp } from "../utils/dateTime.js";









const timestamp = getWIBTimestamp();

const integrationResult = await client.query(
    `INSERT INTO upload_document
        (name, api_name, folder_name, user_id, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $5)
     RETURNING id`,
    [
        institution,
        apiName,
        folderName,
        req.session.userId,
        timestamp
    ]
);









await client.query(
    `UPDATE upload_document
     SET name = $1,
         api_name = $2,
         updated_at = $3
     WHERE id = $4`,
    [
        institution,
        apiName,
        getWIBTimestamp(),
        id
    ]
);









await client.query(
    `UPDATE uploaded_documents
     SET original_filename = $1,
         stored_filename = $2,
         mime_type = $3,
         file_size = $4,
         created_at = $5
     WHERE id = $6
       AND upload_document_id = $7`,
    [
        metadata.original_filename,
        metadata.stored_filename,
        metadata.mime_type,
        metadata.file_size,
        getWIBTimestamp(),
        docId,
        id
    ]
);










await client.query(
    `UPDATE upload_document
     SET updated_at = $1
     WHERE id = $2`,
    [
        getWIBTimestamp(),
        id
    ]
);










import { getWIBTimestamp } from "../utils/dateTime.js";








await client.query(
    `UPDATE api_name
     SET api_name = $1,
         updated_at = $2
     WHERE id = $3`,
    [
        apiName,
        getWIBTimestamp(),
        id
    ]
);










import { getWIBTimestamp } from "../utils/dateTime.js";










const settingsUpdate = await client.query(
    `UPDATE upload_config
     SET max_file_mb = $1,
         max_files = $2,
         max_total_mb = $3,
         updated_at = $4
     WHERE id = 1
     RETURNING id`,
    [
        maxFileMB,
        maxFiles,
        maxTotalMB,
        getWIBTimestamp()
    ]
);











DEFAULT CURRENT_TIMESTAMP CONTOH




DEFAULT (datetime('now', '+7 hours'))









db = new pg.Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5432,
    options: "-c timezone=Asia/Jakarta"
});











import { formatWIBDateTime } from "../utils/dateTime.js";












createdAt = formatWIBDateTime(item.created_at);
updatedAt = formatWIBDateTime(item.updated_at);











SELECT
    id,
    name,
    created_at,
    updated_at
FROM upload_document
ORDER BY id DESC
LIMIT 5;
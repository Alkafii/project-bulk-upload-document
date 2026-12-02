PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL
        CHECK (length(username) <= 50),
    password TEXT NOT NULL
        CHECK (length(password) <= 255),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    role TEXT NOT NULL
        CHECK (length(role) <= 20)
);

CREATE TABLE IF NOT EXISTS user_sessions (
    sid TEXT PRIMARY KEY NOT NULL CHECK (length(sid) <= 255),
    sess TEXT NOT NULL,
    expire TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS upload_document (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
        CHECK (length(name) <= 100),
    api_name TEXT NOT NULL
        CHECK (length(api_name) <= 100),
    folder_name TEXT NOT NULL
        CHECK (length(folder_name) <= 255),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    uploaded_files TEXT,
    user_id INTEGER,
    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS uploaded_documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    upload_document_id INTEGER,
    document_name TEXT NOT NULL
        CHECK (length(document_name) <= 255),
    original_filename TEXT NOT NULL
        CHECK (length(original_filename) <= 255),
    stored_filename TEXT NOT NULL
        CHECK (length(stored_filename) <= 255),
    mime_type TEXT NOT NULL
        CHECK (length(mime_type) <= 100),
    file_size INTEGER NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (upload_document_id)
        REFERENCES upload_document(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS api_name (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    api_name TEXT NOT NULL
        CHECK (
            length(api_name) <= 150
            AND trim(api_name) <> ''
        ),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS unique_api_name_lower
ON api_name (lower(trim(api_name)));

CREATE TABLE IF NOT EXISTS upload_allowed_extensions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    extension TEXT NOT NULL UNIQUE
        CHECK (
            length(extension) > 1
            AND substr(extension, 1, 1) = '.'
            AND substr(extension, 2) NOT GLOB '*[^A-Za-z0-9]*'
        ),
    mime_types TEXT NOT NULL
        CHECK (json_valid(mime_types)),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS upload_config (
    id INTEGER PRIMARY KEY
        DEFAULT 1
        CHECK (id = 1),
    max_file_mb INTEGER NOT NULL DEFAULT 3
        CHECK (max_file_mb > 0),
    max_files INTEGER NOT NULL DEFAULT 20
        CHECK (max_files > 0),
    max_total_mb INTEGER NOT NULL DEFAULT 60
        CHECK (
            max_total_mb > 0
            AND max_total_mb >= max_file_mb
        ),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
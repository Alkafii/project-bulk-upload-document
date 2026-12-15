PRAGMA foreign_keys = ON;

-- Padanan SQLite untuk migrasi PostgreSQL 002 dan 003.
-- Kolom uploaded_documents.workflow_document_id ditambahkan oleh
-- config/sqliteDatabase.js karena tabel lama tidak bisa diubah lewat
-- CREATE TABLE IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS workflow_stages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
        CHECK (length(name) <= 150),
    stage_order INTEGER NOT NULL UNIQUE
        CHECK (stage_order > 0),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
);

CREATE TABLE IF NOT EXISTS workflow_document_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stage_id INTEGER NOT NULL,
    document_name TEXT NOT NULL
        CHECK (length(document_name) <= 255),
    is_required INTEGER NOT NULL DEFAULT 1
        CHECK (is_required IN (0, 1)),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),

    FOREIGN KEY (stage_id)
        REFERENCES workflow_stages(id)
        ON DELETE RESTRICT,

    UNIQUE (stage_id, document_name)
);

CREATE INDEX IF NOT EXISTS idx_workflow_document_stage
    ON workflow_document_types(stage_id);

CREATE INDEX IF NOT EXISTS idx_workflow_stages_active_order
    ON workflow_stages(is_active, stage_order);

CREATE INDEX IF NOT EXISTS idx_workflow_documents_active
    ON workflow_document_types(stage_id, is_active);

CREATE TABLE IF NOT EXISTS integration_workflow_stages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    upload_document_id INTEGER NOT NULL,
    workflow_stage_id INTEGER,
    stage_name_snapshot TEXT NOT NULL
        CHECK (length(stage_name_snapshot) <= 150),
    stage_order_snapshot INTEGER NOT NULL
        CHECK (stage_order_snapshot > 0),
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),

    FOREIGN KEY (upload_document_id)
        REFERENCES upload_document(id)
        ON DELETE CASCADE,

    FOREIGN KEY (workflow_stage_id)
        REFERENCES workflow_stages(id)
        ON DELETE SET NULL,

    UNIQUE (upload_document_id, stage_order_snapshot)
);

CREATE TABLE IF NOT EXISTS integration_workflow_documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    integration_workflow_stage_id INTEGER NOT NULL,
    workflow_document_type_id INTEGER,
    document_name_snapshot TEXT NOT NULL
        CHECK (length(document_name_snapshot) <= 255),
    is_required_snapshot INTEGER NOT NULL DEFAULT 1
        CHECK (is_required_snapshot IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),

    FOREIGN KEY (integration_workflow_stage_id)
        REFERENCES integration_workflow_stages(id)
        ON DELETE CASCADE,

    FOREIGN KEY (workflow_document_type_id)
        REFERENCES workflow_document_types(id)
        ON DELETE SET NULL,

    UNIQUE (integration_workflow_stage_id, document_name_snapshot)
);

CREATE INDEX IF NOT EXISTS idx_integration_workflow_stages_integration
    ON integration_workflow_stages(upload_document_id);

CREATE INDEX IF NOT EXISTS idx_integration_workflow_documents_stage
    ON integration_workflow_documents(integration_workflow_stage_id);

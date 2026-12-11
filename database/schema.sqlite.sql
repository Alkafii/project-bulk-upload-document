PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE CHECK (length(username) <= 150),
    password TEXT NOT NULL CHECK (length(password) <= 255),
    created_at TEXT DEFAULT (datetime('now', '+7 hours')),
    role TEXT NOT NULL DEFAULT 'user' CHECK (length(role) <= 50)
);

CREATE TABLE IF NOT EXISTS api_name (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    api_name TEXT NOT NULL UNIQUE CHECK (length(api_name) <= 150),
    created_at TEXT DEFAULT (datetime('now', '+7 hours')),
    updated_at TEXT DEFAULT (datetime('now', '+7 hours'))
);

CREATE TABLE IF NOT EXISTS upload_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    max_file_mb INTEGER NOT NULL DEFAULT 3 CHECK (max_file_mb > 0),
    max_files INTEGER NOT NULL DEFAULT 20 CHECK (max_files > 0),
    max_total_mb INTEGER NOT NULL DEFAULT 60
        CHECK (max_total_mb > 0 AND max_total_mb >= max_file_mb),
    updated_at TEXT DEFAULT (datetime('now', '+7 hours'))
);

CREATE TABLE IF NOT EXISTS upload_allowed_extensions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    extension TEXT NOT NULL UNIQUE CHECK (
        length(extension) > 1
        AND substr(extension, 1, 1) = '.'
        AND substr(extension, 2) NOT GLOB '*[^A-Za-z0-9]*'
    ),
    mime_types TEXT NOT NULL CHECK (json_valid(mime_types)),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT DEFAULT (datetime('now', '+7 hours'))
);

CREATE TABLE IF NOT EXISTS workflow_stages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE CHECK (length(name) <= 150),
    stage_order INTEGER NOT NULL UNIQUE CHECK (stage_order > 0),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
);

CREATE TABLE IF NOT EXISTS workflow_document_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stage_id INTEGER NOT NULL,
    document_name TEXT NOT NULL CHECK (length(document_name) <= 255),
    is_required INTEGER NOT NULL DEFAULT 1 CHECK (is_required IN (0, 1)),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    CONSTRAINT fk_workflow_document_stage
        FOREIGN KEY (stage_id) REFERENCES workflow_stages(id) ON DELETE RESTRICT,
    CONSTRAINT uq_workflow_document_name UNIQUE (stage_id, document_name)
);

CREATE TABLE IF NOT EXISTS upload_document (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(name) <= 256),
    api_name TEXT NOT NULL CHECK (length(api_name) <= 150),
    folder_name TEXT NOT NULL CHECK (length(folder_name) <= 255),
    created_at TEXT DEFAULT (datetime('now', '+7 hours')),
    updated_at TEXT DEFAULT (datetime('now', '+7 hours')),
    uploaded_files TEXT,
    workflow_mode TEXT NOT NULL DEFAULT 'document',
    user_id INTEGER NOT NULL,
    CONSTRAINT fk_upload_document_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS integration_workflow_stages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    upload_document_id INTEGER NOT NULL,
    workflow_stage_id INTEGER,
    stage_name_snapshot TEXT NOT NULL CHECK (length(stage_name_snapshot) <= 150),
    stage_order_snapshot INTEGER NOT NULL CHECK (stage_order_snapshot > 0),
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    CONSTRAINT fk_integration_workflow_stage_integration
        FOREIGN KEY (upload_document_id) REFERENCES upload_document(id) ON DELETE CASCADE,
    CONSTRAINT fk_integration_workflow_stage_master
        FOREIGN KEY (workflow_stage_id) REFERENCES workflow_stages(id) ON DELETE SET NULL,
    CONSTRAINT uq_integration_workflow_stage_order
        UNIQUE (upload_document_id, stage_order_snapshot)
);

CREATE TABLE IF NOT EXISTS integration_workflow_documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    integration_workflow_stage_id INTEGER NOT NULL,
    workflow_document_type_id INTEGER,
    document_name_snapshot TEXT NOT NULL CHECK (length(document_name_snapshot) <= 255),
    is_required_snapshot INTEGER NOT NULL DEFAULT 1
        CHECK (is_required_snapshot IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    CONSTRAINT fk_integration_workflow_document_stage
        FOREIGN KEY (integration_workflow_stage_id)
        REFERENCES integration_workflow_stages(id) ON DELETE CASCADE,
    CONSTRAINT fk_integration_workflow_document_master
        FOREIGN KEY (workflow_document_type_id)
        REFERENCES workflow_document_types(id) ON DELETE SET NULL,
    CONSTRAINT uq_integration_workflow_document_name
        UNIQUE (integration_workflow_stage_id, document_name_snapshot)
);

CREATE TABLE IF NOT EXISTS uploaded_documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    upload_document_id INTEGER NOT NULL,
    document_name TEXT NOT NULL CHECK (length(document_name) <= 255),
    original_filename TEXT NOT NULL CHECK (length(original_filename) <= 255),
    stored_filename TEXT NOT NULL CHECK (length(stored_filename) <= 255),
    mime_type TEXT NOT NULL CHECK (length(mime_type) <= 100),
    file_size INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now', '+7 hours')),
    workflow_document_id INTEGER,
    CONSTRAINT fk_uploaded_documents_main
        FOREIGN KEY (upload_document_id) REFERENCES upload_document(id) ON DELETE CASCADE,
    CONSTRAINT fk_uploaded_documents_workflow_document
        FOREIGN KEY (workflow_document_id)
        REFERENCES integration_workflow_documents(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS workflow_task_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE CHECK (length(name) <= 150),
    description TEXT,
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
);

CREATE TABLE IF NOT EXISTS workflow_task_template_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    template_id INTEGER NOT NULL,
    title TEXT NOT NULL CHECK (length(title) <= 200),
    description TEXT,
    category TEXT NOT NULL DEFAULT 'Integration' CHECK (length(category) <= 80),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_required INTEGER NOT NULL DEFAULT 1 CHECK (is_required IN (0, 1)),
    FOREIGN KEY (template_id) REFERENCES workflow_task_templates(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS integration_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    upload_document_id INTEGER NOT NULL,
    title TEXT NOT NULL CHECK (length(title) <= 200),
    description TEXT,
    category TEXT NOT NULL DEFAULT 'Integration' CHECK (length(category) <= 80),
    status TEXT NOT NULL DEFAULT 'TODO'
        CHECK (status IN ('TODO','IN_PROGRESS','WAITING','REVIEW','DONE','CANCELLED')),
    priority TEXT NOT NULL DEFAULT 'NORMAL'
        CHECK (priority IN ('LOW','NORMAL','HIGH','URGENT')),
    assigned_to_user_id INTEGER,
    due_date TEXT,
    waiting_reason TEXT,
    is_required INTEGER NOT NULL DEFAULT 1 CHECK (is_required IN (0, 1)),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_by_user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    FOREIGN KEY (upload_document_id) REFERENCES upload_document(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS integration_task_activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL,
    user_id INTEGER,
    action TEXT NOT NULL CHECK (length(action) <= 80),
    details TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    FOREIGN KEY (task_id) REFERENCES integration_tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS integration_task_attachments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL,
    uploaded_document_id INTEGER NOT NULL,
    created_by_user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
    UNIQUE(task_id, uploaded_document_id),
    FOREIGN KEY (task_id) REFERENCES integration_tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_document_id) REFERENCES uploaded_documents(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS user_sessions (
    sid TEXT PRIMARY KEY NOT NULL CHECK (length(sid) <= 255),
    sess TEXT NOT NULL CHECK (json_valid(sess)),
    expire TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_upload_document_user_id
    ON upload_document(user_id);
CREATE INDEX IF NOT EXISTS idx_workflow_document_stage
    ON workflow_document_types(stage_id);
CREATE INDEX IF NOT EXISTS idx_workflow_stages_active_order
    ON workflow_stages(is_active, stage_order);
CREATE INDEX IF NOT EXISTS idx_workflow_documents_active
    ON workflow_document_types(stage_id, is_active);
CREATE INDEX IF NOT EXISTS idx_integration_workflow_stages_integration
    ON integration_workflow_stages(upload_document_id);
CREATE INDEX IF NOT EXISTS idx_integration_workflow_documents_stage
    ON integration_workflow_documents(integration_workflow_stage_id);
CREATE INDEX IF NOT EXISTS idx_uploaded_documents_workflow_document
    ON uploaded_documents(workflow_document_id);
CREATE INDEX IF NOT EXISTS idx_uploaded_documents_upload_document
    ON uploaded_documents(upload_document_id);

CREATE INDEX IF NOT EXISTS idx_integration_tasks_integration_status
    ON integration_tasks(upload_document_id, status, sort_order);
CREATE INDEX IF NOT EXISTS idx_integration_task_activity_task
    ON integration_task_activity(task_id, created_at);
CREATE INDEX IF NOT EXISTS idx_integration_task_attachments_task
    ON integration_task_attachments(task_id);


BEGIN;

-- =========================================
-- 1. TABEL EKSTENSI DOKUMEN
-- =========================================

CREATE TABLE IF NOT EXISTS upload_allowed_extensions (
    id SERIAL PRIMARY KEY,
    extension VARCHAR(20) NOT NULL UNIQUE,
    mime_types TEXT[] NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT check_upload_extension_format
        CHECK (extension ~ '^\.[a-zA-Z0-9]+$')
);


-- =========================================
-- 2. TABEL KONFIGURASI UPLOAD
-- =========================================

CREATE TABLE IF NOT EXISTS upload_settings (
    id SMALLINT PRIMARY KEY DEFAULT 1,

    max_file_mb INTEGER NOT NULL DEFAULT 3,
    max_files INTEGER NOT NULL DEFAULT 20,
    max_total_mb INTEGER NOT NULL DEFAULT 60,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT check_upload_settings_single_row
        CHECK (id = 1),

    CONSTRAINT check_max_file_mb
        CHECK (max_file_mb > 0),

    CONSTRAINT check_max_files
        CHECK (max_files > 0),

    CONSTRAINT check_max_total_mb
        CHECK (max_total_mb > 0),

    CONSTRAINT check_total_size
        CHECK (max_total_mb >= max_file_mb)
);


-- =========================================
-- 3. DATA EKSTENSI AWAL
-- =========================================

INSERT INTO upload_allowed_extensions
    (extension, mime_types)
VALUES
    (
        '.pdf',
        ARRAY['application/pdf']
    ),
    (
        '.doc',
        ARRAY['application/msword']
    ),
    (
        '.docx',
        ARRAY[
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ]
    ),
    (
        '.xls',
        ARRAY['application/vnd.ms-excel']
    ),
    (
        '.xlsx',
        ARRAY[
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ]
    ),
    (
        '.csv',
        ARRAY[
            'text/csv',
            'application/csv',
            'application/vnd.ms-excel'
        ]
    )
ON CONFLICT (extension) DO NOTHING;


-- =========================================
-- 4. KONFIGURASI UPLOAD AWAL
-- =========================================

INSERT INTO upload_settings (
    id,
    max_file_mb,
    max_files,
    max_total_mb
)
VALUES (
    1,
    3,
    20,
    60
)
ON CONFLICT (id) DO NOTHING;

COMMIT;







SELECT *
FROM upload_allowed_extensions
ORDER BY extension;

SELECT *
FROM upload_settings
WHERE id = 1;






UPDATE upload_settings
SET
    max_file_mb = 5,
    max_files = 30,
    max_total_mb = 100,
    updated_at = CURRENT_TIMESTAMP
WHERE id = 1;







INSERT INTO upload_allowed_extensions (
    extension,
    mime_types
)
VALUES (
    '.txt',
    ARRAY['text/plain']
);

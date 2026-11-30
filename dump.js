
BEGIN;

-- Pastikan akun admin tersedia sebelum migrasi dilanjutkan.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM users
        WHERE username = 'admin'
    ) THEN
        RAISE EXCEPTION 'Akun admin tidak ditemukan. Migration dibatalkan.';
    END IF;
END
$$;

-- Hapus kolom users yang tidak digunakan.
ALTER TABLE users
    DROP COLUMN IF EXISTS accname,
    DROP COLUMN IF EXISTS accnum,
    DROP COLUMN IF EXISTS isauth;

-- Pastikan role setiap akun terisi.
UPDATE users
SET role = 'user'
WHERE role IS NULL;

UPDATE users
SET role = 'admin'
WHERE username = 'admin';

ALTER TABLE users
    ALTER COLUMN role SET DEFAULT 'user',
    ALTER COLUMN role SET NOT NULL;

-- Tambahkan kepemilikan pada data integrasi.
ALTER TABLE upload_document
    ADD COLUMN IF NOT EXISTS user_id INTEGER;

-- Seluruh data integrasi lama menjadi milik admin.
UPDATE upload_document
SET user_id = (
    SELECT id
    FROM users
    WHERE username = 'admin'
)
WHERE user_id IS NULL;

ALTER TABLE upload_document
    ALTER COLUMN user_id SET NOT NULL;

-- Tambahkan foreign key jika belum tersedia.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'upload_document_user_id_fkey'
    ) THEN
        ALTER TABLE upload_document
            ADD CONSTRAINT upload_document_user_id_fkey
            FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE RESTRICT;
    END IF;
END
$$;

-- Mempercepat pencarian data berdasarkan pemilik.
CREATE INDEX IF NOT EXISTS idx_upload_document_user_id
    ON upload_document(user_id);

COMMIT;


-- 1. Periksa struktur tabel users
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'users'
ORDER BY ordinal_position;

-- 2. Periksa struktur tabel upload_document
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'upload_document'
ORDER BY ordinal_position;

-- 3. Periksa akun yang sudah tersedia
SELECT id, username
FROM users
ORDER BY id;
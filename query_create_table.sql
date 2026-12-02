-- 1. Tabel users
CREATE TABLE users (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    role VARCHAR(50) DEFAULT 'user'
);

-- 2. Tabel api_name
CREATE TABLE api_name (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    api_name VARCHAR(150) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabel upload_config
CREATE TABLE upload_config (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    max_file_mb INT NOT NULL,
    max_files INT NOT NULL,
    max_total_mb INT NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tabel upload_allowed_extensions
CREATE TABLE upload_allowed_extensions (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    extension VARCHAR(10) NOT NULL UNIQUE,
    mime_types TEXT[] NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Tabel user_sessions
CREATE TABLE user_sessions (
    sid VARCHAR(255) PRIMARY KEY,
    sess JSONB NOT NULL,
    expire TIMESTAMP WITHOUT TIME ZONE NOT NULL
);

-- 6. Tabel upload_document
CREATE TABLE upload_document (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(256) NOT NULL,
    api_name VARCHAR(150) NOT NULL,
    folder_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    uploaded_files TEXT, -- Dapat bernilai NULL sesuai contoh data
    user_id INT,
    CONSTRAINT fk_upload_document_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 7. Tabel uploaded_documents
CREATE TABLE uploaded_documents (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    upload_document_id INT NOT NULL,
    document_name VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_uploaded_documents_main FOREIGN KEY (upload_document_id) REFERENCES upload_document(id) ON DELETE CASCADE
);


=================================================================================================================================


-- Data users
INSERT INTO users (id, username, password, created_at, role) OVERRIDING SYSTEM VALUE VALUES
(8, 'user', '$2b$10$lzO8QNRMlJhmHBknm.fsneuvPtoowi6YIneegHN7DfcsvJheGptp6', '2026-11-23 15:17:52.166791', 'user'),
(5, 'admin', '$2b$10$zSIcKcCUEf3OlO5bOtY/ruNL0.SdEyODSI.tyvBF9bBhUFBXOSqU2', '2026-11-23 15:08:41.238584', 'admin'),
(1, 'jokowi', '$2b$10$wOq4GyQ2psVN1pAsYlq7IOUY.7JRdVjRdIre0ThdelVodQ8cKN4oK', '2026-12-02 09:39:27.439185', 'admin'),
(2, 'prabowo', '$2b$10$uTXJKVQnb6A2PYFjnB5cfeffcquzx8N2.u49lm65tzvn1L6u6MIJC', '2026-12-02 09:42:59.191066', 'user'),
(3, 'gibran', '$2b$10$eCl8nTVo.WaY1mb37VWx7OMKpW.bsw.pVjszc1mwGFb6UdDen0vFW', '2026-12-02 09:43:24.209131', 'user'),
(6, 'anies', '$2b$10$f6efAUI6eRQHq68lazf70O.ssXdnarjhmXPZqNw18VyK.narFb8Oy', '2026-12-02 09:48:41.033373', 'user');

-- Data api_name
INSERT INTO api_name (id, api_name, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
(18, 'Rocket Launcher SNAP', '2026-12-01 15:22:04.404265+07', '2026-12-01 15:22:04.404265+07'),
(19, 'Bomb Explotion SNAP', '2026-12-01 15:48:14.609683+07', '2026-12-01 15:48:14.609683+07'),
(20, 'Nuclear Bomb SNAP', '2026-12-01 16:01:53.722494+07', '2026-12-01 16:01:53.722494+07'),
(21, 'Sukhoi Auto Pilot SNAP', '2026-12-02 11:18:46.310847+07', '2026-12-02 11:18:46.310847+07');

-- Data upload_config
INSERT INTO upload_config (id, max_file_mb, max_files, max_total_mb, updated_at) OVERRIDING SYSTEM VALUE VALUES
(1, 3, 20, 60, '2026-12-02 11:18:06.906838');

-- Data upload_allowed_extensions
INSERT INTO upload_allowed_extensions (id, extension, mime_types, is_active, created_at) OVERRIDING SYSTEM VALUE VALUES
(1, '.pdf', ARRAY['application/pdf'], TRUE, '2026-12-01 13:13:38.357372'),
(2, '.doc', ARRAY['application/msword'], TRUE, '2026-12-01 13:13:38.357372'),
(3, '.docx', ARRAY['application/vnd.openxmlformats-officedocument.wordprocessingml.document'], TRUE, '2026-12-01 13:13:38.357372'),
(4, '.xls', ARRAY['application/vnd.ms-excel'], TRUE, '2026-12-01 13:13:38.357372'),
(5, '.xlsx', ARRAY['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'], TRUE, '2026-12-01 13:13:38.357372'),
(6, '.csv', ARRAY['text/csv','application/csv','application/vnd.ms-excel'], TRUE, '2026-12-01 13:13:38.357372');

-- Data user_sessions
INSERT INTO user_sessions (sid, sess, expire) VALUES
('jEN08etipwBKTRzYSNA2N52bMbr1hBmP', '{"cookie":{"originalMaxAge":900000,"expires":"2026-12-02T07:12:59.783Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"59f489f8424babfd3f7b1c38b72b2ef10a8e58754018862835618030f9efca7b","flash":{}}'::jsonb, '2026-12-02 14:13:00');

-- Data upload_document
INSERT INTO upload_document (id, name, api_name, folder_name, created_at, updated_at, uploaded_files, user_id) OVERRIDING SYSTEM VALUE VALUES
(132, 'Pemda Tel Aviv', 'Nuclear Bomb SNAP', 'integration-49d7694f-3014-4a3a-a3c5-0f3987e16c99', '2026-12-02 09:51:46.31931', '2026-12-02 09:51:46.31931', NULL, 6),
(133, 'Pemda Moscow', 'Bomb Explotion SNAP', 'integration-8a8c2857-45e4-47a0-9b14-b972e3d38fdf', '2026-12-02 09:52:49.45371', '2026-12-02 09:52:49.45371', NULL, 2),
(134, 'Pemda Pyongyang', 'Rocket Launcher SNAP', 'integration-1f1751cf-3b15-489d-80ce-eb7c913dbc51', '2026-12-02 09:54:22.881985', '2026-12-02 09:54:22.881985', NULL, 3);

-- Data uploaded_documents
INSERT INTO uploaded_documents (id, upload_document_id, document_name, original_filename, stored_filename, mime_type, file_size, created_at) OVERRIDING SYSTEM VALUE VALUES
(559, 132, 'Radioactive - Positive', '25 - API Virtual Account - Payment - Negatif.pdf', 'e4b083ef-c0e7-4df7-94a0-81b73caa5e27.pdf', 'application/pdf', 997302, '2026-12-02 09:51:46.31931'),
(560, 132, 'Radioactive -  Negative', '25 - API Virtual Account - Payment - Positif.pdf', '54c1bc3c-429f-4d4a-a22b-544fe7ff70fe.pdf', 'application/pdf', 1427555, '2026-12-02 09:51:46.31931'),
(561, 132, 'Detonator Check Status - Negative', '26 - API Virtual Account - Inquiry Status - Negatif.pdf', '465b42a0-e070-460e-842d-87164ba73b2b.pdf', 'application/pdf', 653401, '2026-12-02 09:51:46.31931'),
(562, 132, 'Detonator Check Status - Positive', '26 - API Virtual Account - Inquiry Status - Positif.pdf', '873674a5-5c3e-4855-8052-f302b1248937.pdf', 'application/pdf', 870784, '2026-12-02 09:51:46.31931'),
(563, 133, 'Bomb Explotion - Negative', '25 - API Virtual Account - Payment - Negatif.pdf', '74cd06b9-ac4f-4d5b-aed5-247e810cd768.pdf', 'application/pdf', 997302, '2026-12-02 09:52:49.45371'),
(564, 133, 'Bomb Explotion - Positive', '25 - API Virtual Account - Payment - Positif.pdf', '6a1bf687-e677-44ae-98dd-10e634a7500f.pdf', 'application/pdf', 1427555, '2026-12-02 09:52:49.45371'),
(565, 133, 'Detonator Check Status - Negative', '26 - API Virtual Account - Inquiry Status - Negatif.pdf', '5d8a81c9-e4a2-40a4-aa33-4fa7ea207785.pdf', 'application/pdf', 653401, '2026-12-02 09:52:49.45371'),
(566, 133, 'Detonator Check Status - Positive', '26 - API Virtual Account - Inquiry Status - Positif.pdf', '557fb36a-d97a-4cec-8019-b36c5851e867.pdf', 'application/pdf', 870784, '2026-12-02 09:52:49.45371'),
(567, 134, 'Rocket Launcer SNAP Explotion - Negatif', '26 - API Virtual Account - Inquiry Status - Negatif.pdf', '638a040b-cb27-484a-a67b-903742584058.pdf', 'application/pdf', 653401, '2026-12-02 09:54:22.881985'),
(568, 134, 'Rocket Launcer SNAP Explotion - Positif', '26 - API Virtual Account - Inquiry Status - Positif.pdf', '87a24706-7731-4401-9f3d-bfac005ef8b9.pdf', 'application/pdf', 870784, '2026-12-02 09:54:22.881985'),
(569, 134, 'Rocket Launcer SNAP Sukhoi Nuclear - Negatif', '25 - API Virtual Account - Payment - Negatif.pdf', 'fca73cfa-92cb-4901-87d0-306a82ac7ac8.pdf', 'application/pdf', 997302, '2026-12-02 09:54:22.881985'),
(570, 134, 'Rocket Launcer SNAP Sukhoi Nuclear - Positif', '25 - API Virtual Account - Payment - Positif.pdf', '9144a236-dd03-46f9-a512-20c480c8b7ea.pdf', 'application/pdf', 1427555, '2026-12-02 09:54:22.881985');

-- 8. Menyelaraskan ulang internal penghitung (Sequence) Identity agar tidak error pada insert data baru berikutnya
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE(MAX(id), 1)) FROM users;
SELECT setval(pg_get_serial_sequence('api_name', 'id'), COALESCE(MAX(id), 1)) FROM api_name;
SELECT setval(pg_get_serial_sequence('upload_config', 'id'), COALESCE(MAX(id), 1)) FROM upload_config;
SELECT setval(pg_get_serial_sequence('upload_allowed_extensions', 'id'), COALESCE(MAX(id), 1)) FROM upload_allowed_extensions;
SELECT setval(pg_get_serial_sequence('upload_document', 'id'), COALESCE(MAX(id), 1)) FROM upload_document;
SELECT setval(pg_get_serial_sequence('uploaded_documents', 'id'), COALESCE(MAX(id), 1)) FROM uploaded_documents;

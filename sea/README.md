# Build SEA untuk RHEL 8 x86_64

Build menghasilkan executable Node.js SEA bernama `dist/bulk-upload`.

## Persyaratan build

- RHEL 8 x86_64 (atau Linux x86_64 dengan glibc >= 2.28).
- Node.js 24.x LTS.
- npm dan akses registry npm saat proses build.
- Koneksi ke PostgreSQL untuk menjalankan aplikasi.

Bangun executable di RHEL 8 atau lingkungan Linux yang kompatibel. Jangan membuat executable Linux dari Windows.

## Build

Dari root repository:

```bash
npm run sea:build
```

Script akan:
1. Memeriksa arsitektur, versi glibc, dan Node.js.
2. Memasang dependency produksi.
3. Membundel kode aplikasi menggunakan esbuild.
4. Membuat SEA preparation blob.
5. Menyuntikkan blob ke binary Node.js menggunakan postject.

## Struktur deployment

Salin item berikut ke direktori deployment:

```text
deployment/
├── bulk-upload                 # executable hasil SEA
├── .env                        # konfigurasi production, jangan commit
├── node_modules/               # dependency native eksternal
├── views/                      # template EJS dan partial
├── public/                     # CSS dan JavaScript frontend
└── data/                        # hanya jika memang dipilih sebagai lokasi data
```

`bcrypt` dan `better-sqlite3` merupakan native dependency dan sengaja dikecualikan dari bundle JavaScript. SEA menggunakan file-based require yang diarahkan ke direktori executable, sehingga folder `node_modules` produksi harus berada di sebelah executable. Instal dependency pada Linux x86_64 dengan Node.js 24 agar native addon cocok dengan target.

Mode deployment yang dituju adalah PostgreSQL. Jika menggunakan SQLite, pastikan native addon `better-sqlite3` juga tersedia dan cocok dengan target.

## Konfigurasi .env

Gunakan konfigurasi PostgreSQL production. Contoh:

```dotenv
NODE_ENV=production
PORT=3000
DB_CLIENT=postgres
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=project_bulk_upload
DB_USER=app_user
DB_PASSWORD=GANTI_PASSWORD
SESSION_SECRET=GANTI_DENGAN_RANDOM_SECRET_MINIMAL_32_KARAKTER
UPLOAD_DATA_DIR=/var/lib/bulk-upload/data
```

Buat direktori data dan berikan hak akses kepada user service:

```bash
sudo mkdir -p /var/lib/bulk-upload/data
sudo chown -R bulkapp:bulkapp /var/lib/bulk-upload
```

Pastikan user service memiliki hak baca pada `views/`, `public/`, `.env`, dan `node_modules/`, serta hak tulis pada `UPLOAD_DATA_DIR`.

## Menjalankan

Jalankan dari direktori deployment agar dotenv dan direktori EJS/static dapat ditemukan:

```bash
cd /opt/bulk-upload
./bulk-upload
```

Aplikasi akan berjalan pada port yang ditentukan oleh `PORT`.

## Catatan

- Executable SEA tidak memuat PostgreSQL server, database, file upload, template EJS, CSS, JavaScript frontend, maupun file konfigurasi rahasia.
- Jangan menaruh `.env`, database, atau dokumen upload ke dalam executable.
- Jangan menyalin folder `data/` dari repository development ke server production. Gunakan direktori data production yang terpisah.
- Build script belum menghasilkan artefak untuk Windows; target ini khusus Linux x86_64.
- Setelah build, lakukan smoke test login, session, upload, download, ZIP, dan akses file sebelum digunakan production.

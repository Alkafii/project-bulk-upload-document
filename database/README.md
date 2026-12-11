# Database Configuration

Aplikasi mendukung dua database: PostgreSQL dan SQLite. Hanya satu database yang digunakan saat aplikasi berjalan. Pemilihannya cukup melalui `.env`; file route dan service tidak perlu diubah ketika berpindah database.

## 1. Pilih database aktif

Atur `DB_CLIENT` di file `.env` pada folder utama project.

### PostgreSQL

```env
DB_CLIENT=postgres
```

Aplikasi memakai koneksi dari `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USER`, dan `DB_PASSWORD`.

### SQLite

```env
DB_CLIENT=sqlite
SQLITE_PATH=./data/bulk_upload_dev.db
```

Nama file SQLite default adalah **`bulk_upload_dev.db`**, dengan lokasi:

```text
data/bulk_upload_dev.db
```

Jika file atau folder `data` belum ada, aplikasi akan membuatnya secara otomatis dan menerapkan struktur dari `database/schema.sqlite.sql`.

`SQLITE_PATH` boleh diubah ke lokasi file lain. Path relatif dihitung dari folder utama project. Setelah mengubah `.env`, restart aplikasi.

## 2. Menyalin data PostgreSQL ke SQLite

Gunakan langkah ini jika SQLite harus berisi salinan data PostgreSQL yang sudah ada.

1. Pastikan PostgreSQL aktif dan konfigurasi koneksinya tersedia di `.env`.
2. Hentikan aplikasi terlebih dahulu agar file SQLite tidak sedang dipakai.
3. Jalankan:

   ```bash
   npm run db:clone:sqlite
   ```

4. Setelah proses clone berhasil, ubah `.env`:

   ```env
   DB_CLIENT=sqlite
   SQLITE_PATH=./data/bulk_upload_dev.db
   ```

5. Jalankan aplikasi kembali:

   ```bash
   npm run dev
   ```

Proses clone terlebih dahulu menerapkan migration dynamic task workflow pada PostgreSQL sumber, lalu memeriksa daftar tabel dan kolom PostgreSQL terhadap schema SQLite. Setelah itu data disalin, jumlah baris setiap tabel dibandingkan, dan foreign key diperiksa. Tabel workflow task (template, task, activity, dan evidence) ikut disalin.

**Penting:** proses clone mengganti isi 16 tabel yang dikelola aplikasi pada file SQLite tujuan. Data lama pada tabel-tabel tersebut akan ditimpa. Tabel lain di luar daftar migrasi tidak dihapus. Penggantian struktur dan data dilakukan dalam satu transaksi SQLite sehingga kegagalan saat proses penggantian akan membatalkan transaksi.

Secara default, proses clone menggunakan konfigurasi PostgreSQL `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USER`, dan `DB_PASSWORD`. Jika sumber PostgreSQL berbeda, gunakan variabel opsional `PG_SOURCE_HOST`, `PG_SOURCE_PORT`, `PG_SOURCE_DATABASE`, `PG_SOURCE_USER`, dan `PG_SOURCE_PASSWORD`.

Clone database hanya menyalin data dan metadata database. File fisik dokumen yang diunggah tidak disalin oleh proses ini. File tersebut berada di `data/uploaded_file` secara default; salin folder tersebut secara terpisah jika berpindah mesin atau lingkungan.

## 3. Membuat SQLite baru tanpa data PostgreSQL

Jika ingin membuat database SQLite kosong untuk pertama kali:

1. Atur `DB_CLIENT=sqlite` dan `SQLITE_PATH=./data/bulk_upload_dev.db` di `.env`.
2. Atur `ADMIN_PASSWORD` dengan password awal yang kuat. `ADMIN_USERNAME` bersifat opsional dan default-nya `admin`.
3. Jalankan:

   ```bash
   npm run db:seed:sqlite
   ```

Script akan menambahkan konfigurasi upload awal, ekstensi file awal, daftar API awal, dan akun admin jika akun tersebut belum tersedia. Password admin di-hash sebelum disimpan. Jika `ADMIN_PASSWORD` tidak diatur, akun admin tidak dibuat.

## 4. File database lokal

Folder `data/` diabaikan oleh Git karena berisi database lokal, file dokumen, dan file sementara. Jangan mengunggah file database atau dokumen pengguna ke repository.

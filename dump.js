npm install better-sqlite3


# SQLite database files
data/*.db
data/*.db-shm
data/*.db-wal




NODE_ENV=development
PORT=3000

# Database selection: sqlite / postgres
DB_CLIENT=sqlite

# SQLite
SQLITE_PATH=./data/bulk_upload_dev.db

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=bulk_upload_document
DB_USER=postgres
DB_PASSWORD=

# Session
SESSION_SECRET=ganti-dengan-random-secret-minimal-32-karakter








// Pembungkus tipis untuk SQLite bawaan Node ("node:sqlite") agar cara pakainya
// sama dengan driver better-sqlite3 yang sebelumnya dipakai proyek ini.
//
// Alasan penggantian: better-sqlite3 membawa file biner (native) yang butuh
// GLIBC 2.29 ke atas, sehingga tidak bisa dimuat di server Linux yang lebih tua
// (error "GLIBC_2.29 not found"). node:sqlite sudah ada di dalam Node, jadi tidak
// ada file biner tambahan yang perlu dikompilasi atau cocok dengan versi Linux.
//
// Syarat: Node 24.15 ke atas (di versi itu modul ini berstatus release candidate).
//
// Perbedaan perilaku yang sengaja disamakan di sini:
//   1. Baris hasil query dari node:sqlite tidak punya prototipe objek biasa,
//      jadi diubah menjadi objek biasa seperti pada better-sqlite3.
//   2. Error node:sqlite memakai kode angka (errcode). Kode itu diterjemahkan ke
//      nama yang dipakai sebelumnya (mis. SQLITE_CONSTRAINT_UNIQUE), karena
//      config/sqliteDatabase.js memetakannya menjadi kode PostgreSQL 23505.
//   3. statement.reader, db.pragma(), db.transaction(), dan db.open tidak ada di
//      node:sqlite, sehingga disediakan ulang di sini.

import { DatabaseSync } from "node:sqlite";

// Kode "extended result code" SQLite -> nama yang dipakai better-sqlite3.
const EXTENDED_CODE_NAMES = new Map([
    [2067, "SQLITE_CONSTRAINT_UNIQUE"],
    [1555, "SQLITE_CONSTRAINT_PRIMARYKEY"],
    [787, "SQLITE_CONSTRAINT_FOREIGNKEY"],
    [275, "SQLITE_CONSTRAINT_CHECK"],
    [1299, "SQLITE_CONSTRAINT_NOTNULL"]
]);

// Kode dasar (8 bit terendah dari errcode) sebagai cadangan.
const PRIMARY_CODE_NAMES = new Map([
    [19, "SQLITE_CONSTRAINT"],
    [5, "SQLITE_BUSY"],
    [6, "SQLITE_LOCKED"]
]);

function translateError(error) {
    if (error && typeof error.errcode === "number") {
        const name =
            EXTENDED_CODE_NAMES.get(error.errcode) ||
            PRIMARY_CODE_NAMES.get(error.errcode & 0xff);

        if (name) {
            error.code = name;
        }
    }

    return error;
}

// lastInsertRowid dan changes bisa berupa bigint pada angka yang sangat besar.
function toNumber(value) {
    if (typeof value === "bigint" && value >= Number.MIN_SAFE_INTEGER && value <= Number.MAX_SAFE_INTEGER) {
        return Number(value);
    }

    return value;
}

class Statement {
    #statement;

    constructor(statement) {
        this.#statement = statement;
    }

    // true bila statement mengembalikan baris (SELECT, RETURNING, PRAGMA tertentu).
    get reader() {
        return this.#statement.columns().length > 0;
    }

    run(...params) {
        try {
            const result = this.#statement.run(...params);

            return {
                changes: toNumber(result.changes),
                lastInsertRowid: toNumber(result.lastInsertRowid)
            };
        } catch (error) {
            throw translateError(error);
        }
    }

    get(...params) {
        try {
            const row = this.#statement.get(...params);

            return row === undefined ? undefined : { ...row };
        } catch (error) {
            throw translateError(error);
        }
    }

    all(...params) {
        try {
            return this.#statement.all(...params).map((row) => ({ ...row }));
        } catch (error) {
            throw translateError(error);
        }
    }
}

export default class Database {
    #database;

    constructor(filename, { timeout = 5000 } = {}) {
        this.#database = new DatabaseSync(filename, { timeout });
    }

    get open() {
        return this.#database.isOpen;
    }

    exec(sql) {
        try {
            this.#database.exec(sql);
        } catch (error) {
            throw translateError(error);
        }

        return this;
    }

    prepare(sql) {
        try {
            return new Statement(this.#database.prepare(sql));
        } catch (error) {
            throw translateError(error);
        }
    }

    // Padanan db.pragma() milik better-sqlite3: mengembalikan baris hasil PRAGMA
    // (kosong untuk PRAGMA yang hanya mengatur nilai).
    pragma(source) {
        return this.prepare(`PRAGMA ${source}`).all();
    }

    // Padanan db.transaction(fn): menjalankan fn di dalam BEGIN ... COMMIT dan
    // membatalkan (ROLLBACK) bila fn melempar error.
    transaction(callback) {
        return (...args) => {
            this.exec("BEGIN");

            try {
                const result = callback(...args);

                this.exec("COMMIT");

                return result;
            } catch (error) {
                try {
                    this.exec("ROLLBACK");
                } catch {
                    // Transaksi sudah dibatalkan oleh SQLite sendiri.
                }

                throw error;
            }
        };
    }

    close() {
        this.#database.close();

        return this;
    }
}

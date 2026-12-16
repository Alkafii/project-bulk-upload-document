import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";

import Database from "../config/sqliteDriver.js";

// Pembungkus node:sqlite harus berperilaku seperti driver better-sqlite3 lama,
// karena seluruh aplikasi, penyimpan sesi, dan skrip migrasi bergantung padanya.
describe("pembungkus driver SQLite (node:sqlite)", () => {
    let db;

    before(() => {
        db = new Database(":memory:");

        db.exec(`
            CREATE TABLE induk (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nama TEXT NOT NULL UNIQUE
            );

            CREATE TABLE anak (
                id INTEGER PRIMARY KEY,
                induk_id INTEGER REFERENCES induk(id),
                nilai INTEGER CHECK (nilai > 0)
            );
        `);

        db.pragma("foreign_keys = ON");
    });

    after(() => {
        db.close();
    });

    test("run mengembalikan changes dan lastInsertRowid berupa angka", () => {
        const result = db.prepare("INSERT INTO induk (nama) VALUES (?)").run("satu");

        assert.equal(result.changes, 1);
        assert.equal(typeof result.lastInsertRowid, "number");
        assert.equal(result.lastInsertRowid, 1);
    });

    test("reader bernilai true untuk SELECT dan RETURNING, false untuk INSERT biasa", () => {
        assert.equal(db.prepare("SELECT * FROM induk").reader, true);
        assert.equal(db.prepare("INSERT INTO induk (nama) VALUES ('x') RETURNING id").reader, true);
        assert.equal(db.prepare("INSERT INTO induk (nama) VALUES ('y')").reader, false);
        assert.equal(db.prepare("UPDATE induk SET nama = nama").reader, false);
    });

    test("baris hasil berupa objek biasa (punya prototipe Object)", () => {
        const row = db.prepare("SELECT id, nama FROM induk WHERE nama = ?").get("satu");

        assert.equal(Object.getPrototypeOf(row), Object.prototype);
        assert.deepEqual(row, { id: 1, nama: "satu" });
        assert.ok(Object.hasOwn(row, "nama"));

        const rows = db.prepare("SELECT id FROM induk ORDER BY id").all();

        assert.ok(rows.every((item) => Object.getPrototypeOf(item) === Object.prototype));
    });

    test("get mengembalikan undefined bila tidak ada baris", () => {
        assert.equal(db.prepare("SELECT * FROM induk WHERE nama = ?").get("tidak-ada"), undefined);
    });

    test("pelanggaran constraint diterjemahkan ke kode yang dipakai aplikasi", () => {
        const expectCode = (fn, code) => {
            assert.throws(fn, (error) => {
                assert.equal(error.code, code);
                return true;
            });
        };

        expectCode(() => db.prepare("INSERT INTO induk (nama) VALUES (?)").run("satu"), "SQLITE_CONSTRAINT_UNIQUE");
        expectCode(() => db.prepare("INSERT INTO induk (id, nama) VALUES (1, ?)").run("lain"), "SQLITE_CONSTRAINT_PRIMARYKEY");
        expectCode(() => db.prepare("INSERT INTO induk (nama) VALUES (NULL)").run(), "SQLITE_CONSTRAINT_NOTNULL");
        expectCode(() => db.prepare("INSERT INTO anak (induk_id, nilai) VALUES (999, 1)").run(), "SQLITE_CONSTRAINT_FOREIGNKEY");
        expectCode(() => db.prepare("INSERT INTO anak (induk_id, nilai) VALUES (1, 0)").run(), "SQLITE_CONSTRAINT_CHECK");
    });

    test("pragma mengembalikan baris untuk query dan array kosong untuk pengaturan", () => {
        const columns = db.pragma("table_info(induk)").map((column) => column.name);

        assert.deepEqual(columns, ["id", "nama"]);
        assert.deepEqual(db.pragma("foreign_keys = ON"), []);
    });

    test("transaction melakukan COMMIT saat sukses dan ROLLBACK saat error", () => {
        const insertTwo = db.transaction((first, second, fail) => {
            db.prepare("INSERT INTO induk (nama) VALUES (?)").run(first);

            if (fail) throw new Error("dibatalkan");

            db.prepare("INSERT INTO induk (nama) VALUES (?)").run(second);
        });

        insertTwo("tx-a", "tx-b", false);

        assert.equal(db.prepare("SELECT COUNT(*) c FROM induk WHERE nama IN ('tx-a', 'tx-b')").get().c, 2);

        assert.throws(() => insertTwo("tx-c", "tx-d", true), /dibatalkan/);

        assert.equal(db.prepare("SELECT COUNT(*) c FROM induk WHERE nama IN ('tx-c', 'tx-d')").get().c, 0);
    });

    test("open bernilai false setelah database ditutup", () => {
        const other = new Database(":memory:");

        assert.equal(other.open, true);

        other.close();

        assert.equal(other.open, false);
    });

    test("bisa membuat dan membuka kembali file database", () => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bulk-upload-driver-"));
        const file = path.join(dir, "uji.db");

        try {
            const first = new Database(file);
            first.exec("CREATE TABLE t (id INTEGER)");
            first.prepare("INSERT INTO t VALUES (?)").run(7);
            first.close();

            const second = new Database(file);

            assert.equal(second.prepare("SELECT id FROM t").get().id, 7);

            second.close();
        } finally {
            fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
        }
    });
});

// Adapter yang menerjemahkan SQL gaya PostgreSQL ($1, ANY, ::int) ke SQLite.
// Modul ini membuat database saat di-import, sehingga env diatur sebelum import.
describe("adapter query PostgreSQL ke SQLite", () => {
    let dir;
    let db;

    before(async () => {
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "bulk-upload-adapter-"));

        process.env.SQLITE_PATH = path.join(dir, "adapter.db");

        ({ default: db } = await import("../config/sqliteDatabase.js"));
    });

    after(async () => {
        await db.end();

        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    });

    test("parameter $1 dan $2 dipetakan sesuai urutan, termasuk yang dipakai berulang", async () => {
        await db.query("INSERT INTO api_name (api_name) VALUES ($1)", ["Alpha"]);

        const result = await db.query(
            "SELECT api_name FROM api_name WHERE api_name = $1 OR LOWER(api_name) = LOWER($1) OR id = $2",
            ["Alpha", 999]
        );

        assert.equal(result.rowCount, 1);
        assert.equal(result.rows[0].api_name, "Alpha");
    });

    test("pelanggaran unik dijawab dengan kode 23505 seperti PostgreSQL", async () => {
        await assert.rejects(
            db.query("INSERT INTO api_name (api_name) VALUES ($1)", ["Alpha"]),
            (error) => error.code === "23505"
        );
    });

    test("= ANY($1::int[]) diterjemahkan menjadi IN (...), termasuk array kosong", async () => {
        await db.query("INSERT INTO api_name (api_name) VALUES ($1)", ["Beta"]);

        const ids = (await db.query("SELECT id FROM api_name ORDER BY id")).rows.map((row) => row.id);
        const found = await db.query("SELECT id FROM api_name WHERE id = ANY($1::int[]) ORDER BY id", [ids]);
        const none = await db.query("SELECT id FROM api_name WHERE id = ANY($1::int[])", [[]]);

        assert.deepEqual(found.rows.map((row) => row.id), ids);
        assert.equal(none.rowCount, 0);
    });

    test("INSERT ... RETURNING mengembalikan baris, dan rowCount UPDATE sesuai perubahan", async () => {
        const inserted = await db.query("INSERT INTO api_name (api_name) VALUES ($1) RETURNING id", ["Gamma"]);

        assert.equal(inserted.rows.length, 1);
        assert.ok(inserted.rows[0].id > 0);

        const updated = await db.query("UPDATE api_name SET api_name = $1 WHERE id = $2", ["Gamma2", inserted.rows[0].id]);

        assert.equal(updated.rowCount, 1);
    });

    test("connect(): BEGIN, ROLLBACK, dan release bekerja pada koneksi terpisah", async () => {
        const client = await db.connect();

        try {
            await client.query("BEGIN");
            await client.query("INSERT INTO api_name (api_name) VALUES ($1)", ["Dibatalkan"]);
            await client.query("ROLLBACK");
        } finally {
            client.release();
        }

        const result = await db.query("SELECT COUNT(*) c FROM api_name WHERE api_name = $1", ["Dibatalkan"]);

        assert.equal(result.rows[0].c, 0);
    });

    test("boolean TRUE/FALSE dan cast ::int dibuang dengan benar", async () => {
        const result = await db.query(
            "SELECT COUNT(*)::int AS total FROM upload_allowed_extensions WHERE is_active = $1",
            [true]
        );

        assert.equal(typeof result.rows[0].total, "number");
    });
});

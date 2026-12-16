import session from "express-session";
import Database from "../config/sqliteDriver.js";
import fs from "node:fs";
import path from "node:path";

class SQLiteSessionStore extends session.Store {
    constructor(options = {}) {
        super();

        const databasePath = path.resolve(
            process.cwd(),
            process.env.SQLITE_PATH || "./data/bulk_upload_dev.db"
        );

        fs.mkdirSync(path.dirname(databasePath), {
            recursive: true
        });

        this.ttl = options.ttl || 15 * 60 * 1000;

        this.db = new Database(databasePath, {
            timeout: 5000
        });

        this.db.pragma("busy_timeout = 5000");

        this.db.exec(`
            CREATE TABLE IF NOT EXISTS user_sessions (
                sid TEXT PRIMARY KEY NOT NULL
                    CHECK (length(sid) <= 255),
                sess TEXT NOT NULL,
                expire TEXT NOT NULL
            );
        `);

        this.insertStatement = this.db.prepare(`
            INSERT INTO user_sessions (sid, sess, expire)
            VALUES (?, ?, ?)
            ON CONFLICT(sid)
            DO UPDATE SET
                sess = excluded.sess,
                expire = excluded.expire
        `);

        this.getStatement = this.db.prepare(`
            SELECT sess, expire
            FROM user_sessions
            WHERE sid = ?
        `);

        this.deleteStatement = this.db.prepare(`
            DELETE FROM user_sessions
            WHERE sid = ?
        `);

        this.pruneExpiredSessions();

        this.pruneTimer = setInterval(
            () => this.pruneExpiredSessions(),
            60 * 60 * 1000
        );

        // Jangan menahan proses Node agar tetap hidup hanya karena timer ini.
        this.pruneTimer.unref();
    }

    pruneExpiredSessions() {
        try {
            if (!this.db?.open) return;

            this.db.prepare(`
                DELETE FROM user_sessions
                WHERE julianday(expire) <= julianday('now')
            `).run();

        } catch (error) {
            console.error(
                "Gagal membersihkan session kedaluwarsa:",
                error
            );
        }
    }

    getExpiry(sessionData) {
        const cookieExpiry = sessionData.cookie?.expires;

        let expiry = cookieExpiry
            ? new Date(cookieExpiry).getTime()
            : Date.now() + this.ttl;

        if (!Number.isFinite(expiry)) {
            expiry = Date.now() + this.ttl;
        }

        return new Date(expiry).toISOString();
    }

    get(sid, callback) {
        try {
            const row = this.getStatement.get(sid);

            if (!row) {
                return callback(null, null);
            }

            if (Date.parse(row.expire) <= Date.now()) {
                this.deleteStatement.run(sid);
                return callback(null, null);
            }

            const sessionData = JSON.parse(row.sess);

            return callback(null, sessionData);

        } catch (error) {
            return callback(error);
        }
    }

    set(sid, sessionData, callback = () => {}) {
        try {
            const expiry = this.getExpiry(sessionData);

            this.insertStatement.run(
                sid,
                JSON.stringify(sessionData),
                expiry
            );

            return callback(null);

        } catch (error) {
            return callback(error);
        }
    }

    touch(sid, sessionData, callback = () => {}) {
        try {
            const expiry = this.getExpiry(sessionData);

            this.db.prepare(`
                UPDATE user_sessions
                SET expire = ?
                WHERE sid = ?
            `).run(expiry, sid);

            return callback(null);

        } catch (error) {
            return callback(error);
        }
    }

    destroy(sid, callback = () => {}) {
        try {
            this.deleteStatement.run(sid);
            return callback(null);

        } catch (error) {
            return callback(error);
        }
    }

    clear(callback = () => {}) {
        try {
            this.db.prepare(`
                DELETE FROM user_sessions
            `).run();

            return callback(null);

        } catch (error) {
            return callback(error);
        }
    }

    length(callback) {
        try {
            const result = this.db.prepare(`
                SELECT COUNT(*) AS total
                FROM user_sessions
                WHERE julianday(expire) > julianday('now')
            `).get();

            return callback(null, result.total);

        } catch (error) {
            return callback(error);
        }
    }

    all(callback) {
        try {
            const rows = this.db.prepare(`
                SELECT sid, sess
                FROM user_sessions
                WHERE julianday(expire) > julianday('now')
            `).all();

            const sessions = rows.map((row) => ({
                ...JSON.parse(row.sess),
                id: row.sid
            }));

            return callback(null, sessions);

        } catch (error) {
            return callback(error);
        }
    }

    close() {
        clearInterval(this.pruneTimer);

        if (this.db?.open) {
            this.db.close();
        }
    }
}

export default SQLiteSessionStore;
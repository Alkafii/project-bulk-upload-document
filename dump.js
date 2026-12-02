
import session from "express-session";
import Database from "better-sqlite3";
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
        if (this.db?.open) {
            this.db.close();
        }
    }
}

export default SQLiteSessionStore;












import session from "express-session";
import flash from "connect-flash";

const databaseClient = (
    process.env.DB_CLIENT || "postgres"
).toLowerCase();

const isProduction = process.env.NODE_ENV === "production";
const sessionSecret = process.env.SESSION_SECRET;

const IDLE_TIMEOUT_MS = 15 * 60 * 1000;
const ABSOLUTE_TIMEOUT_MS = 8 * 60 * 60 * 1000;

const sessionCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/"
};

if (isProduction && !sessionSecret) {
    throw new Error(
        "SESSION_SECRET wajib diatur pada environment production."
    );
}

if (sessionSecret && sessionSecret.length < 32) {
    throw new Error(
        "SESSION_SECRET minimal 32 karakter."
    );
}

// ========================================================
// Session Store
// ========================================================

let sessionStore;

if (databaseClient === "sqlite") {
    const { default: SQLiteSessionStore } =
        await import("./sqliteSessionStore.js");

    sessionStore = new SQLiteSessionStore({
        ttl: IDLE_TIMEOUT_MS
    });

} else if (databaseClient === "postgres") {
    const { default: connectPgSimple } =
        await import("connect-pg-simple");

    const { default: db } =
        await import("../config/database.js");

    const PgSession = connectPgSimple(session);

    sessionStore = new PgSession({
        pool: db,
        tableName: "user_sessions",
        createTableIfMissing: true,
        ttl: IDLE_TIMEOUT_MS / 1000
    });

} else {
    throw new Error(
        `DB_CLIENT tidak dikenal: ${databaseClient}`
    );
}

// ========================================================
// Express Session
// ========================================================

const sessionMiddleware = session({
    store: sessionStore,

    secret:
        sessionSecret ||
        "development-only-secret-change-this",

    resave: false,
    saveUninitialized: false,

    rolling: true,

    cookie: {
        ...sessionCookieOptions,
        maxAge: IDLE_TIMEOUT_MS
    }
});

function clearSessionCookie(res) {
    res.clearCookie(
        "connect.sid",
        sessionCookieOptions
    );
}

function destroyExpiredSession(req, res, reason) {
    console.info(`Session berakhir: ${reason}`);

    if (!req.session) {
        clearSessionCookie(res);
        return res.redirect("/login?expired=1");
    }

    req.session.destroy((error) => {
        if (error) {
            console.error(
                "Gagal menghapus session:",
                error
            );
        }

        clearSessionCookie(res);

        if (
            req.get("X-Requested-With") === "XMLHttpRequest"
        ) {
            return res.status(401).json({
                success: false,
                message: "Sesi Anda telah berakhir. Silakan login kembali.",
                redirectUrl: "/login?expired=1"
            });
        }

        return res.redirect("/login?expired=1");
    });
}

function sessionTimeoutMiddleware(req, res, next) {
    if (!req.session?.userId) {
        return next();
    }

    const now = Date.now();

    const loginAt = Number(req.session.loginAt);
    const lastActivityAt = Number(req.session.lastActivityAt);

    if (
        !Number.isFinite(loginAt) ||
        !Number.isFinite(lastActivityAt)
    ) {
        return destroyExpiredSession(
            req,
            res,
            "Timestamp session tidak tersedia"
        );
    }

    if (now - loginAt >= ABSOLUTE_TIMEOUT_MS) {
        return destroyExpiredSession(
            req,
            res,
            "Absolute timeout tercapai"
        );
    }

    if (now - lastActivityAt >= IDLE_TIMEOUT_MS) {
        return destroyExpiredSession(
            req,
            res,
            "Idle timeout tercapai"
        );
    }

    req.session.lastActivityAt = now;

    return next();
}

const flashMiddleware = flash();

export {
    sessionMiddleware,
    sessionTimeoutMiddleware,
    flashMiddleware
};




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
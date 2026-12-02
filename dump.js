
import session from "express-session";
import flash from "connect-flash";
import connectPgSimple from "connect-pg-simple";
import db from "../config/database.js";

const PgSession = connectPgSimple(session);

const isProduction = process.env.NODE_ENV === "production";
const sessionSecret = process.env.SESSION_SECRET;

// Session policy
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

const sessionMiddleware = session({
    store: new PgSession({
        pool: db,
        tableName: "user_sessions",
        createTableIfMissing: true,
        ttl: IDLE_TIMEOUT_MS / 1000
    }),

    secret: sessionSecret || "development-only-secret-change-this",

    resave: false,
    saveUninitialized: false,

    // Memperpanjang cookie ketika ada request yang valid.
    rolling: true,

    cookie: {
        ...sessionCookieOptions,
        maxAge: IDLE_TIMEOUT_MS
    }
});

function clearSessionCookie(res) {
    res.clearCookie("connect.sid", sessionCookieOptions);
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

    // Session lama tanpa timestamp harus login ulang.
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

    // Batas maksimal 8 jam sejak login.
    if (now - loginAt >= ABSOLUTE_TIMEOUT_MS) {
        return destroyExpiredSession(
            req,
            res,
            "Absolute timeout tercapai"
        );
    }

    // Batas 15 menit tanpa aktivitas.
    if (now - lastActivityAt >= IDLE_TIMEOUT_MS) {
        return destroyExpiredSession(
            req,
            res,
            "Idle timeout tercapai"
        );
    }

    // Perbarui waktu aktivitas, tetapi jangan mengubah loginAt.
    req.session.lastActivityAt = now;

    return next();
}

const flashMiddleware = flash();

export {
    sessionMiddleware,
    sessionTimeoutMiddleware,
    flashMiddleware
};







import {
    sessionMiddleware,
    sessionTimeoutMiddleware,
    flashMiddleware
} from "./middleware/session.js";












app.use(sessionMiddleware);

// Periksa masa berlaku session sebelum CSRF dan routing.
app.use(sessionTimeoutMiddleware);

app.use((req, res, next) => {









router.get("/login", isAlreadyLoggedIn, (req, res) => {
    const expiredMessage = req.query.expired === "1"
        ? "Sesi Anda berakhir. Silakan login kembali."
        : "";

    res.render("login.ejs", {
        errorMessage: req.flash("error")[0] || expiredMessage
    });
});











const loginTimestamp = Date.now();

req.session.userId = user.id;
req.session.username = user.username;
req.session.role = user.role || "user";

req.session.loginAt = loginTimestamp;
req.session.lastActivityAt = loginTimestamp;










import session from "express-session";
import flash from "connect-flash";
import connectPgSimple from "connect-pg-simple";
import db from "../config/database.js";

const PgSession = connectPgSimple(session);

const isProduction = process.env.NODE_ENV === "production";
const sessionSecret = process.env.SESSION_SECRET;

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
        createTableIfMissing: true
    }),

    secret: sessionSecret || "development-only-secret-change-this",

    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 24
    }
});

const flashMiddleware = flash();

export {
    sessionMiddleware,
    flashMiddleware
};
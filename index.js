import "dotenv/config";
import express from "express";
import bodyParser from "body-parser";
import multer from "multer";

import {
    sessionMiddleware,
    sessionTimeoutMiddleware,
    flashMiddleware
} from "./middleware/session.js";

import appRoutes from "./routes/routes.js";

import {
    getUploadMessage
} from "./config/uploadConfig.js";

import {
    randomBytes,
    timingSafeEqual
} from "node:crypto";

import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const port = Number(process.env.PORT) || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(projectRoot, "views"));

app.use(express.static(path.join(projectRoot, "public")));

app.use(
    bodyParser.urlencoded({
        extended: true,
        limit: "2mb"
    })
);

app.use(express.json({
    limit: "2mb"
}));


app.use(sessionMiddleware);
app.use(sessionTimeoutMiddleware);

app.use((req, res, next) => {
    const isLogoutRequest =
        req.method === "POST" &&
        req.path === "/logout";

    const isSessionExpired =
        !req.session?.userId;

    if (isLogoutRequest && isSessionExpired) {
        res.clearCookie("connect.sid", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/"
        });

        return res.redirect("/login?expired=1");
    }

    next();
});


app.use((req, res, next) => {
    if (!req.session.csrfToken) {
        req.session.csrfToken = randomBytes(32).toString("hex");
    }

    res.locals.currentUserRole = req.session?.role || null;
    res.locals.currentUsername = req.session?.username || null;
    res.locals.csrfToken = req.session.csrfToken;
    res.locals.currentPath = req.path;

    next();
});

app.use((req, res, next) => {
    if (!req.session.csrfToken) {
        req.session.csrfToken = randomBytes(32).toString("hex");
    }

    if (
        req.method === "GET" ||
        req.method === "HEAD" ||
        req.method === "OPTIONS"
    ) {
        return next();
    }

    if (
        req.method === "POST" &&
        req.path === "/read_data/upload"
    ) {
        return next();
    }

    const submittedToken =
        req.get("X-CSRF-Token") ||
        req.body?._csrf;

    const rejectCsrf = (message) => {
        if (req.get("X-Requested-With") === "XMLHttpRequest") {
            if (!req.session?.userId) {
                return res.status(401).json({
                    success: false,
                    message: "Sesi Anda telah berakhir. Silakan login kembali.",
                    redirectUrl: "/login?expired=1"
                });
            }

            return res.status(403).json({
                success: false,
                message
            });
        }

        return res.status(403).send(message);
    };

    if (
        typeof submittedToken !== "string" ||
        typeof req.session.csrfToken !== "string"
    ) {
        return rejectCsrf(
            "Permintaan tidak valid. Silakan muat ulang halaman."
        );
    }

    const submittedBuffer = Buffer.from(submittedToken);
    const sessionBuffer = Buffer.from(req.session.csrfToken);

    if (
        submittedBuffer.length !== sessionBuffer.length ||
        !timingSafeEqual(submittedBuffer, sessionBuffer)
    ) {
        return rejectCsrf(
            "Token keamanan tidak valid. Silakan muat ulang halaman."
        );
    }

    next();
});

app.use(flashMiddleware);

app.use(appRoutes);

app.use((err, req, res, next) => {
    const isExpectedUploadError =
        req.path === "/read_data/upload" &&
        (err instanceof multer.MulterError || err.status === 400);

    if (!isExpectedUploadError) {
        console.error("Application error:", err);
    }

    let message =
        err.message || "Terjadi kesalahan pada server.";

    let statusCode = err.status || 500;

    if (err instanceof multer.MulterError) {
        statusCode = 400;

        switch (err.code) {
            case "LIMIT_FILE_COUNT":
                message = getUploadMessage("maxFilesExceeded", {
                    maxFiles: req.uploadConfig?.maxFiles ?? "tidak diketahui"
                });
                break;

            case "LIMIT_FILE_SIZE":
                message = getUploadMessage("fileTooLarge", {
                    maxMB: req.uploadConfig?.maxMB ?? "sesuai konfigurasi"
                });
                break;

            case "LIMIT_UNEXPECTED_FILE":
                message =
                    `Field upload tidak sesuai: ${err.field || "tidak diketahui"}.`;
                break;

            case "LIMIT_PART_COUNT":
                message =
                    "Jumlah bagian data upload melebihi batas.";
                break;

            case "LIMIT_FIELD_COUNT":
                message =
                    "Jumlah field upload melebihi batas.";
                break;

            default:
                message =
                    "Upload gagal. Periksa jumlah dan ukuran file.";
        }
    }

    if (res.headersSent) {
        return next(err);
    }

    if (req.path === "/read_data/upload") {
        const integrationId = Number(req.body?.integrationId);

        if (req.flash) {
            req.flash("error", message);
        }

        return res.redirect(
            Number.isSafeInteger(integrationId) && integrationId > 0
                ? `/read_data?id=${integrationId}`
                : "/"
        );
    }

    if (req.get("X-Requested-With") === "XMLHttpRequest") {
        return res.status(statusCode).json({
            success: false,
            message
        });
    }

    if (req.path === "/read_data") {
        return res.status(statusCode).send(
            "Gagal membuka halaman detail integrasi. Periksa pesan error di terminal server."
        );
    }

    if (req.flash) {
        req.flash("error", message);
    }

    const isUpdate = req.path === "/update_data";

    let redirect = "/upload";

    if (isUpdate && req.query.id) {
        redirect =
            `/update_data?id=${encodeURIComponent(req.query.id)}`;
    }

    return res.redirect(redirect);
});

app.listen(port, (error) => {
    if (error) {
        if (error.code === "EADDRINUSE") {
            console.error(
                `Server gagal berjalan: port ${port} sedang dipakai aplikasi lain.\n` +
                "Ubah nilai PORT di file .env (misalnya PORT=3001), " +
                "atau hentikan aplikasi yang memakai port tersebut."
            );
        } else if (error.code === "EACCES") {
            console.error(
                `Server gagal berjalan: tidak punya izin memakai port ${port}. ` +
                "Gunakan port di atas 1024 atau jalankan dengan izin yang sesuai."
            );
        } else {
            console.error("Server gagal berjalan:", error);
        }

        process.exit(1);
    }

    console.log(`Server berjalan di http://localhost:${port}`);
});
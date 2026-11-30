const alertMessage = document.getElementById("alertMessage");
const alertText = document.getElementById("alertText");
const closeAlert = document.getElementById("closeAlert");

function triggerFlashError(message) {
    alertText.textContent = String(message);

    alertMessage.classList.remove(
        "d-none",
        "alert-success"
    );

    alertMessage.classList.add("alert-danger");

    alertMessage.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function hideAlertMessage() {
    alertMessage.classList.add("d-none");
    alertText.textContent = "";
}

closeAlert.addEventListener("click", hideAlertMessage);









import "dotenv/config";
import express from "express";
import bodyParser from "body-parser";
import multer from "multer";

import {
    sessionMiddleware,
    flashMiddleware
} from "./middleware/session.js";

import documentRoutes from "./routes/routes.js";

import {
    MAX_MB,
    MAX_FILES,
    getUploadMessage
} from "./config/uploadConfig.js";

import {
    randomBytes,
    timingSafeEqual
} from "node:crypto";

const app = express();
const port = Number(process.env.PORT) || 3000;

app.set("view engine", "ejs");

app.use(express.static("public"));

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

// CSRF protection
app.use((req, res, next) => {
    if (!req.session.csrfToken) {
        req.session.csrfToken = randomBytes(32).toString("hex");
    }

    res.locals.csrfToken = req.session.csrfToken;

    if (
        req.method === "GET" ||
        req.method === "HEAD" ||
        req.method === "OPTIONS"
    ) {
        return next();
    }

    const submittedToken =
        req.get("X-CSRF-Token") ||
        req.body?._csrf;

    if (
        typeof submittedToken !== "string" ||
        typeof req.session.csrfToken !== "string"
    ) {
        return res.status(403).send(
            "Permintaan tidak valid. Silakan muat ulang halaman."
        );
    }

    const submittedBuffer = Buffer.from(submittedToken);
    const sessionBuffer = Buffer.from(req.session.csrfToken);

    if (
        submittedBuffer.length !== sessionBuffer.length ||
        !timingSafeEqual(submittedBuffer, sessionBuffer)
    ) {
        return res.status(403).send(
            "Token keamanan tidak valid. Silakan muat ulang halaman."
        );
    }

    next();
});

app.use(flashMiddleware);

app.use(documentRoutes);

// Global error handler
app.use((err, req, res, next) => {
    console.error("Application error:", err);

    let message =
        err.message || "Terjadi kesalahan pada server.";

    let statusCode = err.status || 500;

    if (err instanceof multer.MulterError) {
        statusCode = 400;

        switch (err.code) {
            case "LIMIT_FILE_SIZE":
                message = getUploadMessage("fileTooLarge", {
                    maxMB: MAX_MB
                });
                break;

            case "LIMIT_FILE_COUNT":
                message = getUploadMessage("maxFilesExceeded", {
                    maxFiles: MAX_FILES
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

    // AJAX request
    if (req.get("X-Requested-With") === "XMLHttpRequest") {
        return res.status(statusCode).json({
            success: false,
            message
        });
    }

    // Normal browser request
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

app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
});







const newFiles = req.files?.newDocuments || [];
const replacementFiles = req.files?.replacementFiles || [];

const totalFiles = [
    ...newFiles,
    ...replacementFiles
];

// Validasi jumlah seluruh file baru dan file pengganti
if (totalFiles.length > MAX_FILES) {
    throw new Error(
        getUploadMessage("maxFilesExceeded", {
            maxFiles: MAX_FILES
        })
    );
}

// Validasi total ukuran seluruh file
const totalFileSize = totalFiles.reduce(
    (sum, file) => sum + file.size,
    0
);

if (totalFileSize > MAX_TOTAL_SIZE) {
    throw new Error(
        getUploadMessage("totalSizeExceeded", {
            maxTotalMB: MAX_TOTAL_MB
        })
    );
}

await validateFileSignatures(totalFiles);












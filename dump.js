export {
    STORAGE_ROOT,
    checkAuth,
    checkAdmin,
    isAlreadyLoggedIn,
    text,
    safeOriginalName,
    displayNameFromFile,
    ensureArray,
    cleanupTemporaryFiles,
    validateFileSignatures,
    validateUploadBatch,
    writeUploadedFile,
    insertDocument,
    escapeHTML,
    getIntegration,
    flashError,
    getUploadConfig,
    UPLOAD_MESSAGES,
    getUploadMessage
};








import express from "express";
import db from "../config/database.js";

import {
    checkAuth,
    escapeHTML
} from "./shared.js";

const router = express.Router();

// Pindahkan route GET "/" lama ke sini.

export default router;











import express from "express";
import db from "../config/database.js";
import path from "node:path";
import fs from "node:fs/promises";
import * as archiver from "archiver";
import { randomUUID } from "node:crypto";

import upload from "../middleware/upload.js";

import {
    STORAGE_ROOT,
    checkAuth,
    text,
    safeOriginalName,
    displayNameFromFile,
    ensureArray,
    cleanupTemporaryFiles,
    validateFileSignatures,
    validateUploadBatch,
    writeUploadedFile,
    insertDocument,
    escapeHTML,
    getIntegration,
    flashError,
    getUploadConfig,
    UPLOAD_MESSAGES,
    getUploadMessage
} from "./shared.js";

const router = express.Router();

// Pindahkan seluruh route dokumen dari file lama ke sini.

export default router;











import express from "express";
import db from "../config/database.js";

import {
    checkAdmin,
    escapeHTML,
    flashError
} from "./shared.js";

const router = express.Router();

// Pindahkan seluruh route API Name lama ke sini.

export default router;












import express from "express";
import db from "../config/database.js";

import {
    checkAdmin,
    flashError
} from "./shared.js";

const router = express.Router();

// Pindahkan kedua route upload_config lama ke sini.

export default router;












import express from "express";
import db from "../config/database.js";
import bcrypt from "bcrypt";
import rateLimit from "express-rate-limit";

import {
    isAlreadyLoggedIn,
    text
} from "./shared.js";

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: "Terlalu banyak percobaan login. Silakan coba kembali setelah 15 menit."
});

// Pindahkan ketiga route autentikasi lama ke sini.

export default router;












import express from "express";

import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import documentRoutes from "./documentRoutes.js";
import apiRoutes from "./apiRoutes.js";
import uploadConfigRoutes from "./uploadConfigRoutes.js";

const router = express.Router();

// Authentication
router.use(authRoutes);

// Dashboard
router.use(dashboardRoutes);

// Document management
router.use(documentRoutes);

// API Name management
router.use(apiRoutes);

// Upload configuration
router.use(uploadConfigRoutes);

export default router;












import documentRoutes from "./routes/routes.js";

app.use(documentRoutes);





















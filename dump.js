function renderModalDocuments() {
    const docList = $("#reviewDocList").empty();
    const controls = $("#reviewPaginationControls").empty();

    const totalPages = Math.ceil(selected.length / itemsPerPage);
    const startIndex = (currentModalPage - 1) * itemsPerPage;

    selected
        .slice(startIndex, currentModalPage * itemsPerPage)
        .forEach((item, index) => {
            const itemNumber = startIndex + index + 1;

            const listItem = $("<li>")
                .addClass("list-group-item d-flex align-items-center py-2");

            $("<span>")
                .addClass("text-muted mr-3 font-weight-bold")
                .css("min-width", "25px")
                .text(`${itemNumber}.`)
                .appendTo(listItem);

            $("<span>")
                .addClass("text-primary mr-2")
                .text("📄")
                .appendTo(listItem);

            $("<span>")
                .addClass("text-truncate font-weight-medium")
                .text(item.name.trim())
                .appendTo(listItem);

            docList.append(listItem);
        });

    if (totalPages > 1) {
        const createPageBtn = (label, targetPage, disabled, active) => {
            const item = $("<li>")
                .addClass("page-item")
                .toggleClass("disabled", disabled)
                .toggleClass("active", active);

            $("<a>")
                .addClass("page-link")
                .attr("href", "#")
                .text(label)
                .appendTo(item);

            item.on("click", (event) => {
                event.preventDefault();

                if (!disabled) {
                    currentModalPage = targetPage;
                    renderModalDocuments();
                }
            });

            return item;
        };

        controls.append(
            createPageBtn("&laquo;", currentModalPage - 1, currentModalPage === 1, false)
        );

        for (let i = 1; i <= totalPages; i++) {
            controls.append(
                createPageBtn(i, i, false, currentModalPage === i)
            );
        }

        controls.append(
            createPageBtn("&raquo;", currentModalPage + 1, currentModalPage === totalPages, false)
        );
    }
}





function triggerFlashError(message) {
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    const alert = document.createElement("div");
    alert.className =
        "alert alert-danger alert-dismissible fade show text-center shadow-sm w-100";
    alert.setAttribute("role", "alert");

    const strong = document.createElement("strong");
    strong.textContent = String(message);

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "close";
    closeButton.setAttribute("data-dismiss", "alert");
    closeButton.setAttribute("aria-label", "Close");

    const closeText = document.createElement("span");
    closeText.setAttribute("aria-hidden", "true");
    closeText.textContent = "×";

    closeButton.appendChild(closeText);
    alert.appendChild(strong);
    alert.appendChild(closeButton);

    flashContainer.replaceChildren(alert);
}






<div class="py-2 px-0 w-100">

    <% if (typeof successMessage !== "undefined" && successMessage) { %>
        <div
            class="alert alert-success alert-dismissible fade show text-center shadow-sm mb-3"
            role="alert"
            aria-live="polite"
        >
            <strong><%= successMessage %></strong>

            <button
                type="button"
                class="close"
                data-dismiss="alert"
                aria-label="Close"
            >
                <span aria-hidden="true">&times;</span>
            </button>
        </div>
    <% } %>

    <% if (typeof errorMessage !== "undefined" && errorMessage) { %>
        <div
            class="alert alert-danger alert-dismissible fade show text-center shadow-sm mb-3"
            role="alert"
            aria-live="assertive"
        >
            <strong><%= errorMessage %></strong>

            <button
                type="button"
                class="close"
                data-dismiss="alert"
                aria-label="Close"
            >
                <span aria-hidden="true">&times;</span>
            </button>
        </div>
    <% } %>

</div>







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







import multer from "multer";
import path from "node:path";

import {
    MAX_FILE_SIZE,
    MAX_FILES,
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES,
    ALLOWED_FORMAT_LABEL
} from "../config/uploadConfig.js";

function fileFilter(req, file, callback) {
    const extension = path
        .extname(file.originalname || "")
        .toLowerCase();

    const validExtension = ALLOWED_EXTENSIONS.includes(extension);
    const validMimeType = ALLOWED_MIME_TYPES.has(file.mimetype);

    if (!validExtension || !validMimeType) {
        const error = new Error(
            `Format file tidak didukung. Gunakan ${ALLOWED_FORMAT_LABEL}.`
        );

        error.status = 400;

        return callback(error);
    }

    return callback(null, true);
}

const upload = multer({
    storage: multer.memoryStorage(),

    fileFilter,

    limits: {
        fileSize: MAX_FILE_SIZE,
        files: MAX_FILES,
        fields: 100,
        parts: MAX_FILES + 120
    }
});

export default upload;






NODE_ENV=production
SESSION_SECRET=isi-dengan-random-secret-yang-panjang-dan-acak





SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    rc.delete_rule
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.constraint_schema = kcu.constraint_schema
JOIN information_schema.constraint_column_usage ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.constraint_schema = tc.constraint_schema
JOIN information_schema.referential_constraints rc
    ON rc.constraint_name = tc.constraint_name
    AND rc.constraint_schema = tc.constraint_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'uploaded_documents';


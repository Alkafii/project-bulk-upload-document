npm install express-rate-limit




import { randomBytes, timingSafeEqual } from "node:crypto";








app.use((req, res, next) => {
    // Buat token CSRF untuk session pengguna.
    if (!req.session.csrfToken) {
        req.session.csrfToken = randomBytes(32).toString("hex");
    }

    // Kirim token ke seluruh halaman EJS.
    res.locals.csrfToken = req.session.csrfToken;

    // GET dan HEAD tidak mengubah data.
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
        return next();
    }

    const submittedToken =
        req.get("X-CSRF-Token") ||
        req.body?._csrf;

    if (
        typeof submittedToken !== "string" ||
        typeof req.session.csrfToken !== "string"
    ) {
        return res.status(403).send("Permintaan tidak valid. Silakan muat ulang halaman.");
    }

    const submittedBuffer = Buffer.from(submittedToken);
    const sessionBuffer = Buffer.from(req.session.csrfToken);

    if (
        submittedBuffer.length !== sessionBuffer.length ||
        !timingSafeEqual(submittedBuffer, sessionBuffer)
    ) {
        return res.status(403).send("Token keamanan tidak valid. Silakan muat ulang halaman.");
    }

    next();
});






<input type="hidden" name="_csrf" value="<%= csrfToken %>">








headers: {
    "X-Requested-With": "XMLHttpRequest",
    "X-CSRF-Token": formData.get("_csrf")
}







headers: {
    "X-Requested-With": "XMLHttpRequest",
    "X-CSRF-Token": data.get("_csrf")
}





import rateLimit from "express-rate-limit";






const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: "Terlalu banyak percobaan login. Silakan coba kembali setelah 15 menit."
});





router.post("/login", loginLimiter, async (req, res) => {







async function validateFileSignatures(files = []) {
    const oleSignature = Buffer.from([
        0xD0, 0xCF, 0x11, 0xE0,
        0xA1, 0xB1, 0x1A, 0xE1
    ]);

    for (const file of files) {
        const extension = path.extname(
            file.originalname || ""
        ).toLowerCase();

        const buffer = await fs.readFile(file.path);

        if (buffer.length === 0) {
            throw new Error(`File ${file.originalname} kosong.`);
        }

        let validSignature = false;

        if (extension === ".pdf") {
            validSignature = buffer.subarray(0, 5).equals(
                Buffer.from("%PDF-")
            );
        } else if (extension === ".doc" || extension === ".xls") {
            validSignature = buffer.subarray(0, 8).equals(
                oleSignature
            );
        } else if (extension === ".docx" || extension === ".xlsx") {
            const signature = buffer.subarray(0, 4);

            validSignature =
                signature.equals(Buffer.from([0x50, 0x4B, 0x03, 0x04])) ||
                signature.equals(Buffer.from([0x50, 0x4B, 0x05, 0x06])) ||
                signature.equals(Buffer.from([0x50, 0x4B, 0x07, 0x08]));
        } else if (extension === ".csv") {
            try {
                if (buffer.includes(0x00)) {
                    throw new Error("File bukan CSV teks.");
                }

                new TextDecoder("utf-8", {
                    fatal: true
                }).decode(buffer);

                validSignature = true;
            } catch {
                validSignature = false;
            }
        }

        if (!validSignature) {
            throw new Error(
                `Isi file ${file.originalname} tidak sesuai dengan format ${extension}.`
            );
        }
    }
}

async function validateUploadBatch(files) {
    if (!files?.length) {
        throw new Error("Pilih setidaknya satu dokumen.");
    }

    if (files.length > MAX_FILES) {
        throw new Error(
            `Maksimal ${MAX_FILES} dokumen dalam satu proses.`
        );
    }

    const total = files.reduce(
        (sum, file) => sum + file.size,
        0
    );

    if (total > MAX_TOTAL_SIZE) {
        throw new Error(
            `Total ukuran dokumen maksimal ${MAX_TOTAL_MB} MB.`
        );
    }

    for (const file of files) {
        if (!ALLOWED_EXTENSIONS.includes(
            path.extname(file.originalname || "").toLowerCase()
        )) {
            throw new Error("Ada file dengan format yang tidak didukung.");
        }
    }

    await validateFileSignatures(files);
}







await validateUploadBatch(files);






await validateFileSignatures(totalFiles);













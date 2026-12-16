// Pembantu bersama untuk tes end-to-end.
//
// Setiap file tes memanggil startTestApp(): membuat database SQLite dan folder
// upload sementara di folder temp sistem, mengisi data awal lewat
// database/seed.sqlite.js, lalu menjalankan index.js sebagai server sungguhan
// di port acak. Database, folder data/, dan .env proyek tidak disentuh.

import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import Database from "../../config/sqliteDriver.js";
import bcrypt from "bcrypt";

export const PROJECT_ROOT = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    ".."
);

export const ADMIN_USERNAME = "admin";
export const ADMIN_PASSWORD = "Passw0rd-test-123";
export const USER_PASSWORD = "User-pass-123";

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Tunggu sampai predicate bernilai true. Dipakai untuk pembersihan yang berjalan setelah respons dikirim. */
export async function waitFor(predicate, { timeout = 4000, interval = 50 } = {}) {
    const startedAt = Date.now();

    while (Date.now() - startedAt < timeout) {
        if (await predicate()) return true;
        await sleep(interval);
    }

    return Boolean(await predicate());
}

function findFreePort() {
    return new Promise((resolve, reject) => {
        const probe = net.createServer();

        probe.once("error", reject);
        probe.listen(0, "127.0.0.1", () => {
            const { port } = probe.address();
            probe.close(() => resolve(port));
        });
    });
}

/** Berkas PDF minimal yang lolos pemeriksaan signature "%PDF-". */
export function pdfBlob(label = "isi", extraBytes = 0) {
    const padding = extraBytes ? "0".repeat(extraBytes) : "";

    return new Blob(
        [`%PDF-1.4\n% ${label}\n${padding}\n%%EOF\n`],
        { type: "application/pdf" }
    );
}

/** Klien HTTP dengan cookie jar dan token CSRF, meniru satu pengguna di browser. */
export class Client {
    constructor(base) {
        this.base = base;
        this.jar = new Map();
        this.token = null;
    }

    async req(method, url, { headers = {}, body } = {}) {
        const cookie = [...this.jar]
            .map(([key, value]) => `${key}=${value}`)
            .join("; ");

        const response = await fetch(this.base + url, {
            method,
            body,
            redirect: "manual",
            headers: { ...(cookie ? { cookie } : {}), ...headers }
        });

        for (const line of response.headers.getSetCookie?.() || []) {
            const [pair] = line.split(";");
            const index = pair.indexOf("=");

            this.jar.set(pair.slice(0, index), pair.slice(index + 1));
        }

        return response;
    }

    async login(username, password) {
        const html = await (await this.req("GET", "/login")).text();
        const csrf = html.match(/name="_csrf" value="([^"]+)"/)[1];

        const response = await this.req("POST", "/login", {
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ _csrf: csrf, username, password })
        });

        await this.refreshToken();

        return response;
    }

    /** Ambil halaman dashboard dan simpan token CSRF sesi saat ini. */
    async refreshToken() {
        const html = await (await this.req("GET", "/")).text();

        this.token = html.match(/name="_csrf" value="([^"]+)"/)?.[1] || null;

        return html;
    }

    /** Kirim form urlencoded dengan token CSRF. */
    form(url, fields = {}) {
        const params = new URLSearchParams();

        params.append("_csrf", this.token);

        for (const [key, value] of Object.entries(fields)) {
            if (Array.isArray(value)) value.forEach((item) => params.append(key, String(item)));
            else params.append(key, String(value));
        }

        return this.req("POST", url, {
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: params
        });
    }

    /** Kirim multipart seperti fetch() di halaman upload dan edit (token lewat header). */
    multipart(url, formData, { xhr = true } = {}) {
        return this.req("POST", url, {
            headers: {
                ...(xhr ? { "X-Requested-With": "XMLHttpRequest" } : {}),
                "X-CSRF-Token": this.token
            },
            body: formData
        });
    }
}

export async function startTestApp() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bulk-upload-test-"));
    const port = await findFreePort();
    const base = `http://127.0.0.1:${port}`;

    const env = {
        ...process.env,
        DB_CLIENT: "sqlite",
        SQLITE_PATH: path.join(dir, "test.db"),
        UPLOAD_DATA_DIR: path.join(dir, "data"),
        SESSION_SECRET: "t".repeat(48),
        NODE_ENV: "development",
        PORT: String(port),
        ADMIN_USERNAME,
        ADMIN_PASSWORD
    };

    execFileSync(process.execPath, ["database/seed.sqlite.js"], {
        cwd: PROJECT_ROOT,
        env,
        stdio: "pipe"
    });

    const db = new Database(env.SQLITE_PATH);

    const addUser = (username, role = "user") => {
        db.prepare(
            "INSERT INTO users (username, password, role) VALUES (?, ?, ?)"
        ).run(username, bcrypt.hashSync(USER_PASSWORD, 10), role);
    };

    const server = spawn(process.execPath, ["index.js"], { cwd: PROJECT_ROOT, env });

    let log = "";
    server.stdout.on("data", (chunk) => { log += chunk; });
    server.stderr.on("data", (chunk) => { log += chunk; });

    const exited = new Promise((resolve) => server.once("exit", resolve));

    let ready = false;

    for (let attempt = 0; attempt < 100 && !ready; attempt++) {
        try {
            const response = await fetch(`${base}/login`);
            ready = response.status === 200;
        } catch {
            await sleep(100);
        }
    }

    if (!ready) {
        server.kill();
        throw new Error(`Server uji tidak siap.\n${log}`);
    }

    const uploadRoot = path.join(env.UPLOAD_DATA_DIR, "uploaded_file");
    const tempRoot = path.join(env.UPLOAD_DATA_DIR, ".upload_tmp");
    const listDir = (target) => (fs.existsSync(target) ? fs.readdirSync(target) : []);

    return {
        base,
        db,
        dir,
        dataDir: env.UPLOAD_DATA_DIR,
        uploadRoot,
        tempRoot,
        adminPassword: ADMIN_PASSWORD,
        userPassword: USER_PASSWORD,
        addUser,
        newClient: () => new Client(base),
        serverLog: () => log,

        /** Ringkasan jumlah data dan file, untuk memastikan penolakan tidak meninggalkan residu. */
        counts() {
            const count = (table) => db.prepare(`SELECT COUNT(*) c FROM ${table}`).get().c;

            return {
                integrations: count("upload_document"),
                documents: count("uploaded_documents"),
                stages: count("integration_workflow_stages"),
                workflowDocuments: count("integration_workflow_documents"),
                folders: listDir(uploadRoot).length,
                temp: listDir(tempRoot).length
            };
        },

        /** Jenis dokumen aktif pada stage ke-N (berdasarkan urutan master). */
        stageTypes(order) {
            return db.prepare(`
                SELECT wdt.id, wdt.document_name
                FROM workflow_document_types wdt
                JOIN workflow_stages ws ON ws.id = wdt.stage_id
                WHERE ws.stage_order = ? AND wdt.is_active = 1
                ORDER BY wdt.id
            `).all(order);
        },

        /** Baris error tak terduga di log server (bukan penolakan validasi yang memang diharapkan). */
        unexpectedServerErrors() {
            return log
                .split("\n")
                .filter((line) => /TypeError|ReferenceError|SyntaxError|SQLITE_|UnhandledPromise/.test(line));
        },

        async stop() {
            server.kill();
            await Promise.race([exited, sleep(3000)]);

            try { db.close(); } catch { /* sudah tertutup */ }

            fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
        }
    };
}

/** Buat integrasi baru lewat POST /upload. Mengembalikan { response, json }. */
export async function createIntegration(app, client, { name, api = "QRIS", files }) {
    const types = app.stageTypes(1);
    const formData = new FormData();

    formData.append("_csrf", client.token);
    formData.append("institutionName", name);
    formData.append("integrationType", api);

    files.forEach((file, index) => {
        formData.append("documents", file.blob, file.name);
        formData.append("documentTypeIds", String(file.typeId ?? types[index % types.length].id));
    });

    const response = await client.multipart("/upload", formData);

    return { response, json: await response.json().catch(() => ({})) };
}

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { PROJECT_ROOT } from "./helpers/harness.js";

// Pada Express 5, callback app.listen juga dipanggil saat listen gagal. Dulu pesan
// "Server berjalan" tampil walau port sedang dipakai, lalu proses langsung berhenti.
test("server melaporkan error dan berhenti dengan kode 1 saat port sedang dipakai", async () => {
    const blocker = net.createServer();

    await new Promise((resolve) => blocker.listen(0, resolve));

    const { port } = blocker.address();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bulk-upload-port-"));

    try {
        const child = spawn(process.execPath, ["index.js"], {
            cwd: PROJECT_ROOT,
            env: {
                ...process.env,
                DB_CLIENT: "sqlite",
                SQLITE_PATH: path.join(dir, "test.db"),
                UPLOAD_DATA_DIR: path.join(dir, "data"),
                SESSION_SECRET: "p".repeat(48),
                NODE_ENV: "development",
                PORT: String(port)
            }
        });

        let output = "";
        child.stdout.on("data", (chunk) => { output += chunk; });
        child.stderr.on("data", (chunk) => { output += chunk; });

        const exitCode = await new Promise((resolve) => {
            const timer = setTimeout(() => {
                child.kill();
                resolve("masih-berjalan");
            }, 10000);

            child.once("exit", (code) => {
                clearTimeout(timer);
                resolve(code);
            });
        });

        assert.equal(exitCode, 1, `proses seharusnya berhenti dengan kode 1.\n${output}`);
        assert.ok(!output.includes("Server berjalan"), `tidak boleh mengaku berjalan.\n${output}`);
        assert.match(output, new RegExp(`port ${port} sedang dipakai`));
    } finally {
        blocker.close();
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    }
});

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import { startTestApp } from "./helpers/harness.js";

describe("autentikasi dan otorisasi", () => {
    let app;
    let anon;
    let admin;
    let userA;

    before(async () => {
        app = await startTestApp();
        app.addUser("userA");

        anon = app.newClient();
        admin = app.newClient();
        userA = app.newClient();

        await admin.login("admin", app.adminPassword);
        await userA.login("userA", app.userPassword);
    });

    after(async () => {
        await app.stop();
    });

    test("pengguna anonim diarahkan ke halaman login", async () => {
        const response = await anon.req("GET", "/");

        assert.equal(response.status, 302);
        assert.equal(response.headers.get("location"), "/login");
    });

    test("POST tanpa token CSRF ditolak 403", async () => {
        const response = await anon.req("POST", "/delete", {
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ id: "1" })
        });

        assert.equal(response.status, 403);
    });

    test("request AJAX tanpa sesi dijawab JSON 401 yang bisa dibaca klien", async () => {
        const formData = new FormData();
        formData.append("institutionName", "X");

        const upload = await anon.req("POST", "/upload", {
            headers: {
                "X-Requested-With": "XMLHttpRequest",
                "X-CSRF-Token": "kadaluarsa"
            },
            body: formData
        });
        const uploadJson = await upload.json();

        assert.equal(upload.status, 401);
        assert.equal(uploadJson.success, false);
        assert.match(uploadJson.message, /Sesi/);

        const read = await anon.req("GET", "/read_data?id=1", {
            headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        const readJson = await read.json();

        assert.equal(read.status, 401);
        assert.equal(readJson.success, false);
    });

    test("token CSRF salah pada pengguna yang login dijawab JSON 403", async () => {
        const formData = new FormData();
        formData.append("institutionName", "X");

        const response = await userA.req("POST", "/upload", {
            headers: {
                "X-Requested-With": "XMLHttpRequest",
                "X-CSRF-Token": "salah"
            },
            body: formData
        });
        const json = await response.json();

        assert.equal(response.status, 403);
        assert.equal(json.success, false);
    });

    test("login gagal untuk username tidak terdaftar dan password salah", async () => {
        const unknownUser = await app.newClient().login("tidakada", "apa-saja");

        assert.equal(unknownUser.status, 302);
        assert.equal(unknownUser.headers.get("location"), "/login");

        const wrongPassword = await app.newClient().login("userA", "salah-salah");

        assert.equal(wrongPassword.status, 302);
        assert.equal(wrongPassword.headers.get("location"), "/login");
    });

    test("login berhasil untuk admin dan user biasa", () => {
        assert.ok(admin.token, "admin harus punya token CSRF setelah login");
        assert.ok(userA.token, "userA harus punya token CSRF setelah login");
    });

    for (const page of ["/add_api", "/upload_config", "/workflow_stages", "/workflow_document_types"]) {
        test(`halaman admin ${page}: user biasa ditolak, admin diizinkan`, async () => {
            const asUser = await userA.req("GET", page);

            assert.equal(asUser.status, 302);
            assert.equal(asUser.headers.get("location"), "/");

            const asAdmin = await admin.req("GET", page);

            assert.equal(asAdmin.status, 200);
        });
    }

    test("user biasa tidak bisa menambah API Name lewat POST", async () => {
        await userA.form("/add_api", { apiName: "HackAPI" });

        const total = app.db
            .prepare("SELECT COUNT(*) c FROM api_name WHERE api_name = 'HackAPI'")
            .get().c;

        assert.equal(total, 0);
    });

    test("logout menghapus cookie sesi dengan path yang sama", async () => {
        const client = app.newClient();
        await client.login("userA", app.userPassword);

        const response = await client.req("POST", "/logout", {
            headers: { "X-CSRF-Token": client.token }
        });
        const cookies = (response.headers.getSetCookie?.() || []).join(" | ");

        assert.equal(response.status, 302);
        assert.match(cookies, /connect\.sid=;/);
        assert.match(cookies, /Path=\//);
    });

    test("tidak ada error tak terduga di log server", () => {
        assert.deepEqual(app.unexpectedServerErrors(), []);
    });
});

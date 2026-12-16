import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, test } from "node:test";

import {
    createIntegration,
    pdfBlob,
    startTestApp,
    waitFor
} from "./helpers/harness.js";

// Regresi untuk bug yang pernah ditemukan pada papan Kanban, hapus dokumen,
// pemeriksaan CSRF, dan penggantian dokumen. Skenario berurutan.
describe("papan Kanban, hapus dokumen kustom, CSRF, dan ganti dokumen", () => {
    let app;
    let admin;
    let integration;
    let uploaded;
    let sitStage;
    let sitType;

    const kanban = (fields, { fileName = "k.pdf", csrf = admin.token } = {}) => {
        const formData = new FormData();

        formData.append("_csrf", csrf);
        formData.append("integrationId", String(integration.id));

        for (const [key, value] of Object.entries(fields)) {
            formData.append(key, String(value));
        }

        formData.append("documentFile", pdfBlob(fileName), fileName);

        return admin.req("POST", "/read_data/upload", { body: formData });
    };

    before(async () => {
        app = await startTestApp();

        admin = app.newClient();
        await admin.login("admin", app.adminPassword);

        const { json } = await createIntegration(app, admin, {
            name: "Mitra Uji",
            files: [{ blob: pdfBlob("a"), name: "a.pdf" }]
        });

        assert.equal(json.success, true, JSON.stringify(json));

        integration = app.db
            .prepare("SELECT id, folder_name FROM upload_document")
            .get();
        uploaded = app.db
            .prepare("SELECT id, stored_filename FROM uploaded_documents WHERE upload_document_id = ?")
            .get(integration.id);

        sitStage = app.db.prepare(`
            SELECT id, workflow_stage_id
            FROM integration_workflow_stages
            WHERE upload_document_id = ? AND stage_order_snapshot = 2
        `).get(integration.id);

        sitType = app.db
            .prepare("SELECT id, document_name FROM workflow_document_types WHERE stage_id = ? ORDER BY id LIMIT 1")
            .get(sitStage.workflow_stage_id);
    });

    after(async () => {
        await app.stop();
    });

    test("dokumen hasil upload terhubung ke dokumen workflow (mode SQLite punya tabel workflow)", () => {
        const row = app.db
            .prepare("SELECT workflow_document_id w FROM uploaded_documents WHERE id = ?")
            .get(uploaded.id);

        assert.ok(row.w);
    });

    test("Kanban: jenis dokumen + nama tampilan kustom tidak membuat baris workflow ganda", async () => {
        const response = await kanban({
            stageId: sitStage.id,
            documentTypeId: sitType.id,
            customDocumentName: "Nama Kustom"
        });

        assert.equal(response.status, 302);
        assert.equal(response.headers.get("location"), `/read_data?id=${integration.id}`);

        const workflowRows = app.db.prepare(`
            SELECT COUNT(*) c
            FROM integration_workflow_documents
            WHERE integration_workflow_stage_id = ? AND workflow_document_type_id = ?
        `).get(sitStage.id, sitType.id).c;

        const fileRow = app.db
            .prepare("SELECT document_name n FROM uploaded_documents WHERE document_name = 'Nama Kustom'")
            .get();

        assert.equal(workflowRows, 1);
        assert.ok(fileRow, "nama tampilan kustom harus tersimpan pada baris file");
    });

    test("menonaktifkan lalu mengaktifkan jenis dokumen menyinkronkan konfigurasi tanpa error", async () => {
        for (let attempt = 1; attempt <= 2; attempt++) {
            const response = await admin.form(`/workflow_document_types/${sitType.id}/toggle`);

            assert.equal(response.status, 302, `toggle ke-${attempt}`);
        }

        const active = app.db
            .prepare("SELECT is_active a FROM workflow_document_types WHERE id = ?")
            .get(sitType.id).a;

        assert.equal(active, 1);
    });

    test("dokumen kustom yang file-nya dihapus tidak menggantung di workflow", async () => {
        await kanban(
            { stageId: sitStage.id, documentTypeId: "custom", customDocumentName: "Lampiran X" },
            { fileName: "c.pdf" }
        );

        const custom = app.db.prepare(`
            SELECT id, workflow_document_id w
            FROM uploaded_documents
            WHERE document_name = 'Lampiran X'
        `).get();

        assert.ok(custom, "dokumen kustom harus tersimpan");

        const response = await admin.req(
            "POST",
            `/delete_file?id=${integration.id}&documentId=${custom.id}`,
            { headers: { "X-CSRF-Token": admin.token } }
        );

        assert.equal(response.status, 302);

        const left = app.db
            .prepare("SELECT COUNT(*) c FROM integration_workflow_documents WHERE id = ?")
            .get(custom.w).c;

        assert.equal(left, 0);
    });

    test("token CSRF salah pada Kanban ditolak dan folder temp tetap bersih", async () => {
        const response = await kanban(
            { stageId: sitStage.id, documentTypeId: sitType.id },
            { fileName: "bad.pdf", csrf: "token-salah" }
        );

        assert.equal(response.status, 302);

        await waitFor(() => app.counts().temp === 0);

        assert.equal(app.counts().temp, 0);
    });

    test("ganti dokumen lewat update_data mengganti file lama dengan file baru", async () => {
        const folder = path.join(app.uploadRoot, integration.folder_name);
        const oldPath = path.join(folder, uploaded.stored_filename);

        assert.ok(fs.existsSync(oldPath), "file lama harus ada sebelum diganti");

        const formData = new FormData();

        formData.append("_csrf", admin.token);
        formData.append("institutionName", "Mitra Uji");
        formData.append("integrationType", "QRIS");
        formData.append("replacementFiles", pdfBlob("pengganti"), "baru.pdf");
        formData.append("replacementDocumentIds", String(uploaded.id));

        const json = await (await admin.multipart(`/update_data?id=${integration.id}`, formData)).json();

        assert.equal(json.success, true, JSON.stringify(json));

        const after = app.db
            .prepare("SELECT original_filename o, stored_filename s FROM uploaded_documents WHERE id = ?")
            .get(uploaded.id);

        assert.equal(after.o, "baru.pdf");
        assert.ok(!fs.existsSync(oldPath), "file lama harus terhapus");
        assert.ok(fs.existsSync(path.join(folder, after.s)), "file baru harus ada");
    });

    test("ganti dokumen tanpa ID dokumen pengganti ditolak dan temp tetap bersih", async () => {
        const formData = new FormData();

        formData.append("_csrf", admin.token);
        formData.append("institutionName", "Mitra Uji");
        formData.append("integrationType", "QRIS");
        formData.append("replacementFiles", pdfBlob("x"), "x.pdf");

        const json = await (await admin.multipart(`/update_data?id=${integration.id}`, formData)).json();

        assert.equal(json.success, false);
        assert.match(json.message, /pengganti/);

        await waitFor(() => app.counts().temp === 0);

        assert.equal(app.counts().temp, 0);
    });

    test("menghapus dan mengganti dokumen yang sama dalam satu permintaan ditolak", async () => {
        const formData = new FormData();

        formData.append("_csrf", admin.token);
        formData.append("institutionName", "Mitra Uji");
        formData.append("integrationType", "QRIS");
        formData.append("deleteDocumentIds", String(uploaded.id));
        formData.append("replacementFiles", pdfBlob("x"), "x.pdf");
        formData.append("replacementDocumentIds", String(uploaded.id));

        const json = await (await admin.multipart(`/update_data?id=${integration.id}`, formData)).json();

        assert.equal(json.success, false);

        const stillThere = app.db
            .prepare("SELECT COUNT(*) c FROM uploaded_documents WHERE id = ?")
            .get(uploaded.id).c;

        assert.equal(stillThere, 1);
    });

    test("tidak ada error tak terduga di log server", () => {
        assert.deepEqual(app.unexpectedServerErrors(), []);
    });
});

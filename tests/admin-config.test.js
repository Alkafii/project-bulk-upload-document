import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import {
    createIntegration,
    pdfBlob,
    startTestApp
} from "./helpers/harness.js";

// Skenario berurutan: API Name, konfigurasi upload, lalu stage dan jenis dokumen.
// Satu integrasi milik userA dibuat di awal untuk memeriksa efek perubahan master
// terhadap integrasi yang sudah ada.
describe("konfigurasi admin: API Name, upload config, stage, jenis dokumen", () => {
    let app;
    let admin;
    let userA;
    let integration;

    const one = (sql, ...params) => app.db.prepare(sql).get(...params);
    const all = (sql, ...params) => app.db.prepare(sql).all(...params);

    before(async () => {
        app = await startTestApp();
        app.addUser("userA");

        admin = app.newClient();
        userA = app.newClient();

        await admin.login("admin", app.adminPassword);
        await userA.login("userA", app.userPassword);

        const { json } = await createIntegration(app, userA, {
            name: "Mitra A",
            files: [{ blob: pdfBlob("a"), name: "a.pdf" }]
        });

        assert.equal(json.success, true, JSON.stringify(json));

        integration = one("SELECT id FROM upload_document WHERE name = 'Mitra A'");
    });

    after(async () => {
        await app.stop();
    });

    describe("API Name", () => {
        test("menambah API Name baru", async () => {
            await admin.form("/add_api", { apiName: "API Baru" });

            assert.equal(one("SELECT COUNT(*) c FROM api_name WHERE api_name = 'API Baru'").c, 1);
        });

        test("duplikat yang hanya beda huruf kapital ditolak", async () => {
            await admin.form("/add_api", { apiName: "api baru" });

            assert.equal(one("SELECT COUNT(*) c FROM api_name WHERE lower(api_name) = 'api baru'").c, 1);
        });

        test("API Name lebih dari 150 karakter ditolak", async () => {
            await admin.form("/add_api", { apiName: "x".repeat(151) });

            assert.equal(one("SELECT COUNT(*) c FROM api_name WHERE length(api_name) > 150").c, 0);
        });

        test("mengganti nama API Name ikut mengubah integrasi yang memakainya", async () => {
            const row = one("SELECT id FROM api_name WHERE api_name = 'QRIS'");

            await admin.form("/add_api/update", { id: row.id, apiName: "QRIS Baru" });

            assert.equal(
                one("SELECT api_name a FROM upload_document WHERE id = ?", integration.id).a,
                "QRIS Baru"
            );

            await admin.form("/add_api/update", { id: row.id, apiName: "QRIS" });

            assert.equal(
                one("SELECT api_name a FROM upload_document WHERE id = ?", integration.id).a,
                "QRIS"
            );
        });

        test("API Name yang masih dipakai integrasi tidak bisa dihapus", async () => {
            const row = one("SELECT id FROM api_name WHERE api_name = 'QRIS'");

            await admin.form("/add_api/delete", { id: row.id });

            assert.equal(one("SELECT COUNT(*) c FROM api_name WHERE id = ?", row.id).c, 1);
        });

        test("API Name yang tidak dipakai bisa dihapus", async () => {
            const row = one("SELECT id FROM api_name WHERE api_name = 'API Baru'");

            await admin.form("/add_api/delete", { id: row.id });

            assert.equal(one("SELECT COUNT(*) c FROM api_name WHERE id = ?", row.id).c, 0);
        });
    });

    describe("konfigurasi upload", () => {
        let extensionIds;
        let pdfId;

        before(() => {
            const extensions = all("SELECT id, extension FROM upload_allowed_extensions");

            extensionIds = extensions.map((item) => item.id);
            pdfId = extensions.find((item) => item.extension === ".pdf").id;
        });

        test("batas total lebih kecil dari batas per file ditolak", async () => {
            await admin.form("/upload_config", {
                maxFileMB: 5, maxFiles: 2, maxTotalMB: 4, allowedExtensions: [pdfId]
            });

            assert.equal(one("SELECT max_file_mb m FROM upload_config").m, 3);
        });

        test("tanpa ekstensi yang dipilih ditolak", async () => {
            await admin.form("/upload_config", {
                maxFileMB: 3, maxFiles: 2, maxTotalMB: 6, allowedExtensions: []
            });

            assert.equal(one("SELECT COUNT(*) c FROM upload_allowed_extensions WHERE is_active = 1").c, 3);
        });

        test("nilai yang bukan angka ditolak", async () => {
            await admin.form("/upload_config", {
                maxFileMB: "abc", maxFiles: 2, maxTotalMB: 6, allowedExtensions: [pdfId]
            });

            assert.equal(one("SELECT max_files m FROM upload_config").m, 20);
        });

        test("konfigurasi valid tersimpan dan langsung dipakai", async () => {
            await admin.form("/upload_config", {
                maxFileMB: 3, maxFiles: 2, maxTotalMB: 6, allowedExtensions: [pdfId]
            });

            assert.equal(one("SELECT max_files m FROM upload_config").m, 2);
            assert.equal(one("SELECT COUNT(*) c FROM upload_allowed_extensions WHERE is_active = 1").c, 1);

            const tooMany = await createIntegration(app, userA, {
                name: "Mitra Batas",
                files: [
                    { blob: pdfBlob("1"), name: "1.pdf" },
                    { blob: pdfBlob("2"), name: "2.pdf" },
                    { blob: pdfBlob("3"), name: "3.pdf" }
                ]
            });

            assert.equal(tooMany.json.success, false, "3 file harus ditolak karena batas baru adalah 2");

            const docx = await createIntegration(app, userA, {
                name: "Mitra Docx",
                files: [{
                    blob: new Blob(["PK\x03\x04abc"], {
                        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    }),
                    name: "a.docx"
                }]
            });

            assert.equal(docx.json.success, false, "ekstensi yang dinonaktifkan harus ditolak");
        });

        test("konfigurasi dapat dipulihkan", async () => {
            await admin.form("/upload_config", {
                maxFileMB: 3, maxFiles: 20, maxTotalMB: 60, allowedExtensions: extensionIds
            });

            assert.equal(one("SELECT max_files m FROM upload_config").m, 20);
        });
    });

    describe("stage workflow dan jenis dokumen", () => {
        let insertedStage;
        let documentType;

        test("menambah stage di posisi 2 merapikan urutan dan tersinkron ke integrasi lama", async () => {
            const before = one("SELECT COUNT(*) c FROM workflow_stages").c;

            await admin.form("/workflow_stages", { name: "Stage Sisip", stageOrder: 2 });

            const ordered = all("SELECT name, stage_order FROM workflow_stages ORDER BY stage_order");

            assert.equal(ordered.length, before + 1);
            assert.equal(ordered[1].name, "Stage Sisip");
            assert.ok(ordered.every((stage, index) => stage.stage_order === index + 1));

            const snapshot = all(`
                SELECT stage_name_snapshot n, stage_order_snapshot o
                FROM integration_workflow_stages
                WHERE upload_document_id = ?
                ORDER BY stage_order_snapshot
            `, integration.id);

            assert.equal(snapshot.length, ordered.length);
            assert.equal(snapshot[1].n, "Stage Sisip");
            assert.ok(snapshot.every((stage, index) => stage.o === index + 1));

            insertedStage = one("SELECT id FROM workflow_stages WHERE name = 'Stage Sisip'");
        });

        test("nama stage duplikat dan urutan di luar rentang ditolak", async () => {
            await admin.form("/workflow_stages", { name: "stage sisip", stageOrder: 1 });

            assert.equal(one("SELECT COUNT(*) c FROM workflow_stages WHERE lower(name) = 'stage sisip'").c, 1);

            await admin.form("/workflow_stages", { name: "Terlalu Jauh", stageOrder: 99 });

            assert.equal(one("SELECT COUNT(*) c FROM workflow_stages WHERE name = 'Terlalu Jauh'").c, 0);
        });

        test("memindahkan stage ke posisi lain menjaga urutan tetap rapat", async () => {
            await admin.form(`/workflow_stages/${insertedStage.id}/update`, {
                name: "Stage Sisip 2", stageOrder: 5, isActive: "true"
            });

            const ordered = all("SELECT name, stage_order FROM workflow_stages ORDER BY stage_order");

            assert.equal(ordered[4].name, "Stage Sisip 2");
            assert.ok(ordered.every((stage, index) => stage.stage_order === index + 1));
        });

        test("menonaktifkan dan mengaktifkan kembali stage", async () => {
            await admin.form(`/workflow_stages/${insertedStage.id}/toggle`);

            assert.equal(one("SELECT is_active a FROM workflow_stages WHERE id = ?", insertedStage.id).a, 0);

            await admin.form(`/workflow_stages/${insertedStage.id}/toggle`);

            assert.equal(one("SELECT is_active a FROM workflow_stages WHERE id = ?", insertedStage.id).a, 1);
        });

        test("menambah jenis dokumen tersinkron ke integrasi lama", async () => {
            await admin.form("/workflow_document_types", {
                documentName: "Dokumen Baru Z", stageId: insertedStage.id, isRequired: "on"
            });

            documentType = one("SELECT id FROM workflow_document_types WHERE document_name = 'Dokumen Baru Z'");

            assert.ok(documentType);
            assert.ok(
                one("SELECT COUNT(*) c FROM integration_workflow_documents WHERE workflow_document_type_id = ?", documentType.id).c >= 1
            );
        });

        test("nama jenis dokumen duplikat pada stage yang sama ditolak", async () => {
            await admin.form("/workflow_document_types", {
                documentName: "dokumen baru z", stageId: insertedStage.id, isRequired: "on"
            });

            assert.equal(
                one("SELECT COUNT(*) c FROM workflow_document_types WHERE lower(document_name) = 'dokumen baru z'").c,
                1
            );
        });

        test("mengganti nama jenis dokumen tersinkron ke integrasi", async () => {
            await admin.form(`/workflow_document_types/${documentType.id}/update`, {
                documentName: "Dokumen Z Rename",
                stageId: insertedStage.id,
                isRequired: "on",
                isActive: "true"
            });

            const snapshotName = one(
                "SELECT document_name_snapshot n FROM integration_workflow_documents WHERE workflow_document_type_id = ? LIMIT 1",
                documentType.id
            ).n;

            assert.equal(snapshotName, "Dokumen Z Rename");
        });

        test("jenis dokumen yang dipakai integrasi dan stage yang punya jenis dokumen tidak bisa dihapus", async () => {
            await admin.form(`/workflow_document_types/${documentType.id}/delete`);

            assert.equal(one("SELECT COUNT(*) c FROM workflow_document_types WHERE id = ?", documentType.id).c, 1);

            await admin.form(`/workflow_stages/${insertedStage.id}/delete`);

            assert.equal(one("SELECT COUNT(*) c FROM workflow_stages WHERE id = ?", insertedStage.id).c, 1);
        });

        test("stage yang sudah tersnapshot di integrasi tidak bisa dihapus walau kosong", async () => {
            await admin.form("/workflow_stages", { name: "Stage Kosong", stageOrder: 1 });

            const empty = one("SELECT id FROM workflow_stages WHERE name = 'Stage Kosong'");

            await admin.form(`/workflow_stages/${empty.id}/delete`);

            assert.equal(one("SELECT COUNT(*) c FROM workflow_stages WHERE id = ?", empty.id).c, 1);
        });

        test("form upload memakai stage pertama yang punya dokumen walau stage di urutan 1 kosong", async () => {
            assert.equal(
                one("SELECT name FROM workflow_stages ORDER BY stage_order LIMIT 1").name,
                "Stage Kosong"
            );

            const response = await userA.req("GET", "/upload");
            const html = await response.text();

            assert.equal(response.status, 200);
            assert.ok(html.includes("Form Pendaftaran API"));
        });
    });

    test("tidak ada error tak terduga di log server", () => {
        assert.deepEqual(app.unexpectedServerErrors(), []);
    });
});

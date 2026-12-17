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

// Skenario ini berurutan dan saling bergantung (data dari tes sebelumnya dipakai
// tes berikutnya), sama seperti alur pengguna sebenarnya.
describe("siklus hidup integrasi: upload, akses, edit, hapus", () => {
    let app;
    let admin;
    let userA;
    let userB;
    let integrationA;
    let integrationB;
    let firstDocumentIdA;

    const updateForm = (client, name, api, fields = []) => {
        const formData = new FormData();

        formData.append("_csrf", client.token);
        formData.append("institutionName", name);
        formData.append("integrationType", api);

        for (const [key, value, filename] of fields) {
            if (filename) formData.append(key, value, filename);
            else formData.append(key, value);
        }

        return formData;
    };

    before(async () => {
        app = await startTestApp();
        app.addUser("userA");
        app.addUser("userB");

        admin = app.newClient();
        userA = app.newClient();
        userB = app.newClient();

        await admin.login("admin", app.adminPassword);
        await userA.login("userA", app.userPassword);
        await userB.login("userB", app.userPassword);
    });

    after(async () => {
        await app.stop();
    });

    describe("upload", () => {
        test("upload 3 file sekaligus tersimpan di database dan disk", async () => {
            const { json } = await createIntegration(app, userA, {
                name: "Mitra A",
                files: [
                    { blob: pdfBlob("1"), name: "satu.pdf" },
                    { blob: pdfBlob("2"), name: "dua.pdf" },
                    { blob: pdfBlob("3"), name: "tiga.pdf" }
                ]
            });

            assert.equal(json.success, true, JSON.stringify(json));

            integrationA = app.db
                .prepare("SELECT id, folder_name FROM upload_document WHERE name = 'Mitra A'")
                .get();

            const rows = app.db
                .prepare("SELECT id FROM uploaded_documents WHERE upload_document_id = ? ORDER BY id")
                .all(integrationA.id);

            firstDocumentIdA = rows[0].id;

            assert.equal(rows.length, 3);
            assert.equal(
                fs.readdirSync(path.join(app.uploadRoot, integrationA.folder_name)).length,
                3
            );
        });

        const rejections = [
            [
                "ekstensi tidak diizinkan",
                () => [{ blob: new Blob(["MZ"], { type: "application/x-msdownload" }), name: "a.exe" }]
            ],
            [
                "isi file bukan PDF",
                () => [{ blob: new Blob(["ini teks biasa"], { type: "application/pdf" }), name: "palsu.pdf" }]
            ],
            [
                "file kosong",
                () => [{ blob: new Blob([""], { type: "application/pdf" }), name: "kosong.pdf" }]
            ],
            [
                "file melebihi batas ukuran",
                () => [{ blob: pdfBlob("besar", 4 * 1024 * 1024), name: "besar.pdf" }]
            ],
            [
                "jenis dokumen bukan milik stage pertama",
                () => [{ blob: pdfBlob("x"), name: "x.pdf", typeId: app.stageTypes(2)[0].id }]
            ],
            [
                "jenis dokumen tidak ada",
                () => [{ blob: pdfBlob("x"), name: "x.pdf", typeId: 999999 }]
            ]
        ];

        for (const [label, buildFiles] of rejections) {
            test(`ditolak tanpa residu: ${label}`, async () => {
                const before = app.counts();

                const { response, json } = await createIntegration(app, userA, {
                    name: "Mitra Gagal",
                    files: buildFiles()
                });

                assert.equal(json.success, false, JSON.stringify(json));
                assert.ok(response.status >= 400);

                // Pembersihan folder/temp berjalan setelah respons dikirim.
                await waitFor(() => JSON.stringify(app.counts()) === JSON.stringify(before));

                assert.deepEqual(app.counts(), before);
            });
        }

        test("ditolak: API Name tidak terdaftar", async () => {
            const { json } = await createIntegration(app, userA, {
                name: "Mitra Gagal",
                api: "TIDAK_TERDAFTAR",
                files: [{ blob: pdfBlob("x"), name: "x.pdf" }]
            });

            assert.equal(json.success, false);
        });

        test("ditolak: nama mitra kosong", async () => {
            const { json } = await createIntegration(app, userA, {
                name: "   ",
                files: [{ blob: pdfBlob("x"), name: "x.pdf" }]
            });

            assert.equal(json.success, false);
        });

        test("ditolak: jumlah jenis dokumen tidak sama dengan jumlah file", async () => {
            const types = app.stageTypes(1);
            const before = app.counts();
            const formData = new FormData();

            formData.append("_csrf", userA.token);
            formData.append("institutionName", "Mitra Gagal");
            formData.append("integrationType", "QRIS");
            formData.append("documents", pdfBlob("1"), "1.pdf");
            formData.append("documentTypeIds", String(types[0].id));
            formData.append("documentTypeIds", String(types[1].id));

            const json = await (await userA.multipart("/upload", formData)).json();

            assert.equal(json.success, false);
            await waitFor(() => JSON.stringify(app.counts()) === JSON.stringify(before));
            assert.deepEqual(app.counts(), before);
        });

        test("ditolak: melebihi jumlah file maksimum (21 > 20)", async () => {
            const before = app.counts();
            const formData = new FormData();

            formData.append("_csrf", userA.token);
            formData.append("institutionName", "Mitra Gagal");
            formData.append("integrationType", "QRIS");

            for (let i = 0; i < 21; i++) {
                formData.append("documents", pdfBlob(String(i)), `f${i}.pdf`);
                formData.append("documentTypeIds", String(app.stageTypes(1)[0].id));
            }

            const json = await (await userA.multipart("/upload", formData)).json();

            assert.equal(json.success, false);
            await waitFor(() => JSON.stringify(app.counts()) === JSON.stringify(before));
            assert.deepEqual(app.counts(), before);
        });

        test("userB dapat membuat integrasinya sendiri", async () => {
            const { json } = await createIntegration(app, userB, {
                name: "Mitra B",
                files: [{ blob: pdfBlob("b"), name: "b.pdf" }]
            });

            assert.equal(json.success, true, JSON.stringify(json));

            integrationB = app.db
                .prepare("SELECT id, folder_name FROM upload_document WHERE name = 'Mitra B'")
                .get();

            assert.ok(integrationB);
        });
    });

    describe("isolasi antar pengguna", () => {
        for (const [route, buildUrl] of [
            ["/read_data", () => `/read_data?id=${integrationA.id}`],
            ["/update_data", () => `/update_data?id=${integrationA.id}`],
            ["/download_zip", () => `/download_zip?id=${integrationA.id}`],
            ["/view_file", () => `/view_file?documentId=${firstDocumentIdA}`]
        ]) {
            test(`userB tidak bisa membuka ${route} milik userA`, async () => {
                const response = await userB.req("GET", buildUrl());

                assert.equal(response.status, 404);
            });
        }

        test("userB tidak bisa menghapus dokumen milik userA", async () => {
            await userB.req(
                "POST",
                `/delete_file?id=${integrationA.id}&documentId=${firstDocumentIdA}`,
                { headers: { "X-CSRF-Token": userB.token } }
            );

            const total = app.db
                .prepare("SELECT COUNT(*) c FROM uploaded_documents WHERE id = ?")
                .get(firstDocumentIdA).c;

            assert.equal(total, 1);
        });

        test("userB tidak bisa menghapus integrasi milik userA", async () => {
            await userB.form("/delete", { id: String(integrationA.id) });

            const total = app.db
                .prepare("SELECT COUNT(*) c FROM upload_document WHERE id = ?")
                .get(integrationA.id).c;

            assert.equal(total, 1);
        });

        test("userB tidak bisa mengubah integrasi milik userA lewat update_data", async () => {
            const formData = updateForm(userB, "Diretas", "QRIS", [
                ["deleteDocumentIds", String(firstDocumentIdA)]
            ]);

            await userB.multipart(`/update_data?id=${integrationA.id}`, formData);

            const name = app.db
                .prepare("SELECT name FROM upload_document WHERE id = ?")
                .get(integrationA.id).name;
            const docs = app.db
                .prepare("SELECT COUNT(*) c FROM uploaded_documents WHERE id = ?")
                .get(firstDocumentIdA).c;

            assert.equal(name, "Mitra A");
            assert.equal(docs, 1);
        });

        test("userB tidak bisa menambah dokumen ke integrasi userA lewat papan Kanban", async () => {
            const formData = new FormData();

            formData.append("_csrf", userB.token);
            formData.append("integrationId", String(integrationA.id));
            formData.append("stageId", "1");
            formData.append("documentTypeId", "custom");
            formData.append("customDocumentName", "Sisipan");
            formData.append("documentFile", pdfBlob("z"), "z.pdf");

            await userB.req("POST", "/read_data/upload", { body: formData });

            const total = app.db
                .prepare("SELECT COUNT(*) c FROM uploaded_documents WHERE document_name = 'Sisipan'")
                .get().c;

            assert.equal(total, 0);
        });

        test("admin dapat membaca integrasi milik userA", async () => {
            const response = await admin.req("GET", `/read_data?id=${integrationA.id}`);

            assert.equal(response.status, 200);
        });

        test("id integrasi yang tidak valid dijawab 400", async () => {
            const response = await userA.req("GET", "/read_data?id=abc");

            assert.equal(response.status, 400);
        });
    });

    describe("membuka dan mengunduh dokumen", () => {
        test("view_file menampilkan PDF secara inline", async () => {
            const response = await userA.req("GET", `/view_file?documentId=${firstDocumentIdA}`);
            const body = Buffer.from(await response.arrayBuffer());

            assert.equal(response.status, 200);
            assert.match(response.headers.get("content-disposition") || "", /inline/);
            assert.equal(body.subarray(0, 5).toString(), "%PDF-");
        });

        test("download_zip menghasilkan ZIP valid berisi 3 berkas", async () => {
            const response = await userA.req("GET", `/download_zip?id=${integrationA.id}`);
            const zip = Buffer.from(await response.arrayBuffer());
            const entries = (zip.toString("latin1").match(/PK\x03\x04/g) || []).length;

            assert.equal(response.status, 200);
            assert.equal(zip.subarray(0, 2).toString(), "PK");
            assert.match(response.headers.get("content-type"), /zip/);
            assert.equal(entries, 3);
        });
    });

    describe("dashboard", () => {
        test("user hanya melihat integrasinya sendiri, admin melihat semuanya", async () => {
            const userHtml = await userA.refreshToken();
            const adminHtml = await admin.refreshToken();

            assert.ok(userHtml.includes("Mitra A"));
            assert.ok(!userHtml.includes("Mitra B"));
            assert.ok(adminHtml.includes("Mitra A"));
            assert.ok(adminHtml.includes("Mitra B"));
        });
    });

    describe("edit dokumen pada stage aktif", () => {
        // Tiga file untuk tiga jenis dokumen sudah melengkapi stage 1, sehingga stage aktif = stage 2.
        const documentsOfStage = (integrationId, order) => app.db.prepare(`
            SELECT iwd.id
            FROM integration_workflow_documents iwd
            JOIN integration_workflow_stages iws ON iws.id = iwd.integration_workflow_stage_id
            WHERE iws.upload_document_id = ? AND iws.stage_order_snapshot = ?
            ORDER BY iwd.id
        `).all(integrationId, order);

        test("hapus dokumen lama sekaligus tambah dokumen baru pada stage aktif", async () => {
            const stored = app.db
                .prepare("SELECT stored_filename f FROM uploaded_documents WHERE id = ?")
                .get(firstDocumentIdA).f;
            const target = documentsOfStage(integrationA.id, 2)[0];

            const formData = updateForm(userA, "Mitra A", "QRIS", [
                ["deleteDocumentIds", String(firstDocumentIdA)],
                ["newDocuments", pdfBlob("baru"), "baru.pdf"],
                ["newWorkflowDocumentIds", String(target.id)]
            ]);

            const json = await (await userA.multipart(`/update_data?id=${integrationA.id}`, formData)).json();

            assert.equal(json.success, true, JSON.stringify(json));

            const remaining = app.db
                .prepare("SELECT COUNT(*) c FROM uploaded_documents WHERE id = ?")
                .get(firstDocumentIdA).c;

            assert.equal(remaining, 0);
            assert.ok(
                !fs.existsSync(path.join(app.uploadRoot, integrationA.folder_name, stored)),
                "file lama harus ikut terhapus dari disk"
            );
        });

        test("dokumen di stage yang belum aktif ditolak tanpa residu", async () => {
            const target = documentsOfStage(integrationA.id, 3)[0];
            const before = app.counts();

            const formData = updateForm(userA, "Mitra A", "QRIS", [
                ["newDocuments", pdfBlob("x"), "x.pdf"],
                ["newWorkflowDocumentIds", String(target.id)]
            ]);

            const json = await (await userA.multipart(`/update_data?id=${integrationA.id}`, formData)).json();

            assert.equal(json.success, false, JSON.stringify(json));

            await waitFor(() => app.counts().temp === 0);

            assert.equal(app.counts().documents, before.documents);
            assert.equal(app.counts().temp, 0);
        });

        test("permintaan tanpa perubahan apa pun ditolak", async () => {
            const formData = updateForm(userA, "Mitra A", "QRIS");
            const json = await (await userA.multipart(`/update_data?id=${integrationA.id}`, formData)).json();

            assert.equal(json.success, false);
        });

        test("menghapus dokumen milik integrasi lain ditolak dan tidak menghapus apa pun", async () => {
            const otherDocument = app.db
                .prepare("SELECT id FROM uploaded_documents WHERE upload_document_id = ?")
                .get(integrationB.id).id;

            const formData = updateForm(userA, "Mitra A", "QRIS", [
                ["deleteDocumentIds", String(otherDocument)]
            ]);

            const json = await (await userA.multipart(`/update_data?id=${integrationA.id}`, formData)).json();
            const stillThere = app.db
                .prepare("SELECT COUNT(*) c FROM uploaded_documents WHERE id = ?")
                .get(otherDocument).c;

            assert.equal(json.success, false);
            assert.equal(stillThere, 1);
        });
    });

    describe("workflow sampai selesai", () => {
        test("seluruh dokumen workflow terisi stage demi stage", async () => {
            const rows = app.db.prepare(`
                SELECT iwd.id, iws.stage_order_snapshot AS stage
                FROM integration_workflow_documents iwd
                JOIN integration_workflow_stages iws ON iws.id = iwd.integration_workflow_stage_id
                WHERE iws.upload_document_id = ?
                ORDER BY iws.stage_order_snapshot, iwd.id
            `).all(integrationB.id);

            for (const row of rows) {
                const filled = app.db
                    .prepare("SELECT COUNT(*) c FROM uploaded_documents WHERE workflow_document_id = ?")
                    .get(row.id).c;

                if (filled) continue;

                const formData = updateForm(userB, "Mitra B", "QRIS", [
                    ["newDocuments", pdfBlob("s" + row.id), `d${row.id}.pdf`],
                    ["newWorkflowDocumentIds", String(row.id)]
                ]);

                const json = await (await userB.multipart(`/update_data?id=${integrationB.id}`, formData)).json();

                assert.equal(json.success, true, `stage ${row.stage}, dokumen ${row.id}: ${JSON.stringify(json)}`);
            }

            const incomplete = app.db.prepare(`
                SELECT COUNT(*) c
                FROM integration_workflow_documents iwd
                JOIN integration_workflow_stages iws ON iws.id = iwd.integration_workflow_stage_id
                WHERE iws.upload_document_id = ?
                  AND NOT EXISTS (
                      SELECT 1 FROM uploaded_documents ud WHERE ud.workflow_document_id = iwd.id
                  )
            `).get(integrationB.id).c;

            assert.equal(incomplete, 0);
        });

        test("halaman detail menampilkan 100% dan semua stage selesai", async () => {
            const html = await (await userB.req("GET", `/read_data?id=${integrationB.id}`)).text();

            assert.match(html, /100%/);
            assert.match(html, /All Stages Completed/);
        });

        test("setelah workflow selesai, dokumen baru lewat update_data ditolak", async () => {
            const anyDocument = app.db.prepare(`
                SELECT iwd.id
                FROM integration_workflow_documents iwd
                JOIN integration_workflow_stages iws ON iws.id = iwd.integration_workflow_stage_id
                WHERE iws.upload_document_id = ?
                ORDER BY iwd.id LIMIT 1
            `).get(integrationB.id);

            const formData = updateForm(userB, "Mitra B", "QRIS", [
                ["newDocuments", pdfBlob("lagi"), "lagi.pdf"],
                ["newWorkflowDocumentIds", String(anyDocument.id)]
            ]);

            const json = await (await userB.multipart(`/update_data?id=${integrationB.id}`, formData)).json();

            assert.equal(json.success, false);
        });
    });

    describe("accordion 'Current Documents' di halaman edit", () => {
        // Mengembalikan setiap accordion stage beserta status buka-tutupnya.
        const readAccordions = async (client, integrationId) => {
            const html = await (await client.req("GET", `/update_data?id=${integrationId}`)).text();

            return [...html.matchAll(/<details\s+class="ud-stage-accordion([^"]*)"\s*([^>]*)>/g)].map((match) => ({
                classes: match[1].trim(),
                open: /\bopen\b/.test(match[2])
            }));
        };

        test("workflow selesai: seluruh stage tertutup, termasuk stage terakhir", async () => {
            const accordions = await readAccordions(userB, integrationB.id);

            assert.equal(accordions.length, 5);
            assert.ok(accordions.every((item) => item.classes.includes("is-completed")));
            assert.deepEqual(
                accordions.filter((item) => item.open),
                [],
                "tidak boleh ada accordion yang terbuka saat workflow selesai"
            );
        });

        test("workflow berjalan: hanya stage aktif yang terbuka", async () => {
            const accordions = await readAccordions(userA, integrationA.id);
            const opened = accordions.filter((item) => item.open);

            assert.equal(opened.length, 1);
            assert.ok(opened[0].classes.includes("is-active"));
        });
    });

    describe("hapus integrasi", () => {
        test("hapus integrasi menghapus data turunan dan folder fisik", async () => {
            const folder = path.join(app.uploadRoot, integrationB.folder_name);

            assert.ok(fs.existsSync(folder), "folder harus ada sebelum dihapus");

            const response = await userB.form("/delete", { id: String(integrationB.id) });

            assert.equal(response.status, 302);

            await waitFor(() => !fs.existsSync(folder));

            const count = (sql) => app.db.prepare(sql).get(integrationB.id).c;

            assert.equal(count("SELECT COUNT(*) c FROM upload_document WHERE id = ?"), 0);
            assert.equal(count("SELECT COUNT(*) c FROM uploaded_documents WHERE upload_document_id = ?"), 0);
            assert.equal(count("SELECT COUNT(*) c FROM integration_workflow_stages WHERE upload_document_id = ?"), 0);

            const orphans = app.db.prepare(`
                SELECT COUNT(*) c FROM integration_workflow_documents
                WHERE integration_workflow_stage_id NOT IN (SELECT id FROM integration_workflow_stages)
            `).get().c;

            assert.equal(orphans, 0);
            assert.ok(!fs.existsSync(folder));
            assert.ok(
                fs.readdirSync(app.uploadRoot).every((name) => !name.startsWith(".deleting")),
                "tidak boleh ada sisa folder karantina"
            );
        });

        test("ID duplikat ditolak 400", async () => {
            const response = await userA.form("/delete", { id: "1,1" });

            assert.equal(response.status, 400);
        });

        test("ID bukan angka tidak merusak server", async () => {
            const response = await userA.form("/delete", { id: "abc" });

            assert.ok(response.status >= 400 && response.status < 600);
        });
    });

    test("tidak ada error tak terduga di log server", () => {
        assert.deepEqual(app.unexpectedServerErrors(), []);
    });
});

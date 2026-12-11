import express from "express";
import db from "../config/database.js";
import { STORAGE_ROOT } from "../config/storage.js";
import { checkAuth, getIntegration, flashError, escapeHTML, text } from "./shared.js";
import { ensureTaskWorkflowSchema, getTaskProgress } from "../services/taskWorkflowService.js";

const router = express.Router();
const STATUSES = ["TODO", "IN_PROGRESS", "WAITING", "REVIEW", "DONE", "CANCELLED"];
const COLUMNS = [
    { key: "TODO", label: "To Do" },
    { key: "IN_PROGRESS", label: "In Progress" },
    { key: "WAITING", label: "Waiting" },
    { key: "REVIEW", label: "Review" },
    { key: "DONE", label: "Done" }
];

await ensureTaskWorkflowSchema();

function canManageIntegration(integration, req) {
    return integration && (
        req.session.role === "admin" ||
        Number(integration.user_id) === Number(req.session.userId)
    );
}

async function getTaskIntegration(integrationId, req) {
    const result = await db.query(
        `SELECT i.*
         FROM upload_document i
         WHERE i.id = $1
           AND (
               $2 = 'admin'
               OR i.user_id = $3
               OR EXISTS (
                   SELECT 1 FROM integration_tasks assigned
                   WHERE assigned.upload_document_id = i.id
                     AND assigned.assigned_to_user_id = $3
               )
           )`,
        [integrationId, req.session.role, req.session.userId]
    );
    return result.rows[0] || null;
}

async function getTask(taskId, req) {
    const result = await db.query(
        `SELECT t.*, i.user_id, i.name AS partner_name
         FROM integration_tasks t
         JOIN upload_document i ON i.id = t.upload_document_id
         WHERE t.id = $1
           AND (
               $2 = 'admin'
               OR i.user_id = $3
               OR t.assigned_to_user_id = $3
           )`,
        [taskId, req.session.role, req.session.userId]
    );
    return result.rows[0] || null;
}

async function logActivity(client, taskId, userId, action, details = "") {
    await client.query(
        `INSERT INTO integration_task_activity (task_id, user_id, action, details)
         VALUES ($1, $2, $3, $4)`,
        [taskId, userId, action, details]
    );
}

router.get("/new_integration", checkAuth, async (req, res) => {
    try {
        const [apis, templates] = await Promise.all([
            db.query("SELECT api_name FROM api_name ORDER BY api_name ASC"),
            db.query("SELECT id, name, description FROM workflow_task_templates WHERE is_active = TRUE ORDER BY name ASC")
        ]);
        return res.render("new_integration.ejs", {
            apis: apis.rows,
            templates: templates.rows,
            successMessage: req.flash("success")[0] || "",
            errorMessage: req.flash("error")[0] || ""
        });
    } catch (error) {
        console.error("GET /new_integration:", error);
        return res.status(500).send("Gagal menyiapkan form integrasi.");
    }
});

router.post("/new_integration", checkAuth, async (req, res) => {
    let client;
    let folderPath;
    let folderCreated = false;

    try {
        const partner = text(req.body.partnerName, 256);
        const apiName = text(req.body.apiName, 150);
        const templateId = Number(req.body.templateId);

        if (!partner || !apiName) {
            return flashError(req, res, "Partner dan API Name wajib diisi.", "/new_integration");
        }
        if (!Number.isSafeInteger(templateId) || templateId <= 0) {
            return flashError(req, res, "Template task tidak valid.", "/new_integration");
        }

        const apiCheck = await db.query(
            "SELECT id FROM api_name WHERE api_name = $1 LIMIT 1",
            [apiName]
        );
        if (!apiCheck.rows.length) {
            return flashError(req, res, "API Name tidak ditemukan.", "/new_integration");
        }

        const templateCheck = await db.query(
            "SELECT id FROM workflow_task_templates WHERE id = $1 AND is_active = TRUE",
            [templateId]
        );
        if (!templateCheck.rows.length) {
            return flashError(req, res, "Template tidak tersedia.", "/new_integration");
        }

        const folderName = `integration-${randomUUID()}`;
        folderPath = path.join(STORAGE_ROOT, folderName);
        await fs.mkdir(folderPath, { recursive: true });
        folderCreated = true;

        client = await db.connect();
        await client.query("BEGIN");

        const created = await client.query(
            `INSERT INTO upload_document
                (name, api_name, folder_name, user_id, workflow_mode)
             VALUES ($1, $2, $3, $4, 'task')
             RETURNING id`,
            [partner, apiName, folderName, req.session.userId]
        );
        const integrationId = created.rows[0].id;

        const templateItems = await client.query(
            `SELECT title, description, category, sort_order, is_required
             FROM workflow_task_template_items
             WHERE template_id = $1
             ORDER BY sort_order ASC, id ASC`,
            [templateId]
        );

        if (!templateItems.rows.length) {
            throw new Error("Template belum memiliki task.");
        }

        for (const item of templateItems.rows) {
            const task = await client.query(
                `INSERT INTO integration_tasks
                    (upload_document_id, title, description, category, is_required, sort_order, created_by_user_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING id`,
                [integrationId, item.title, item.description, item.category, item.is_required, item.sort_order, req.session.userId]
            );
            await logActivity(client, task.rows[0].id, req.session.userId, "TASK_CREATED", "Task dibuat dari template.");
        }

        await client.query("COMMIT");
        req.flash("success", "Integrasi dan task awal berhasil dibuat.");
        return res.redirect(`/workflow_board?id=${integrationId}`);
    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});
        if (folderCreated) await fs.rm(folderPath, { recursive: true, force: true }).catch(() => {});
        console.error("POST /new_integration:", error);
        return flashError(req, res, "Gagal membuat integrasi. Periksa kembali data yang dimasukkan.", "/new_integration");
    } finally {
        client?.release();
    }
});

router.get("/workflow_board", checkAuth, async (req, res) => {
    try {
        const id = Number(req.query.id);
        if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).send("ID integrasi tidak valid.");

        const integration = await getTaskIntegration(id, req);
        if (!integration) return res.status(404).send("Data integrasi tidak ditemukan.");
        if (integration.workflow_mode !== "task") return res.redirect(`/read_data?id=${id}`);

        const [taskResult, userResult, fileResult, activityResult, attachmentResult, progress] = await Promise.all([
            db.query(
                `SELECT t.*, u.username AS assigned_username
                 FROM integration_tasks t
                 LEFT JOIN users u ON u.id = t.assigned_to_user_id
                 WHERE t.upload_document_id = $1
                 ORDER BY t.sort_order ASC, t.id ASC`,
                [id]
            ),
            db.query("SELECT id, username FROM users ORDER BY username ASC"),
            db.query(
                `SELECT id, document_name, original_filename, file_size
                 FROM uploaded_documents
                 WHERE upload_document_id = $1
                 ORDER BY id DESC`,
                [id]
            ),
            db.query(
                `SELECT a.*, u.username
                 FROM integration_task_activity a
                 JOIN integration_tasks t ON t.id = a.task_id
                 LEFT JOIN users u ON u.id = a.user_id
                 WHERE t.upload_document_id = $1
                 ORDER BY a.created_at DESC
                 LIMIT 40`,
                [id]
            ),
            db.query(
                `SELECT a.task_id, d.id, d.document_name, d.original_filename, d.file_size
                 FROM integration_task_attachments a
                 JOIN uploaded_documents d ON d.id = a.uploaded_document_id
                 JOIN integration_tasks t ON t.id = a.task_id
                 WHERE t.upload_document_id = $1
                 ORDER BY a.id ASC`,
                [id]
            ),
            getTaskProgress(id)
        ]);

        const tasks = taskResult.rows;
        const canManageAllTasks =
            req.session.role === "admin" ||
            Number(integration.user_id) === Number(req.session.userId);

        for (const task of tasks) {
            task.canEdit = canManageAllTasks ||
                Number(task.assigned_to_user_id) === Number(req.session.userId);
            task.attachments = attachmentResult.rows.filter(
                attachment => Number(attachment.task_id) === Number(task.id)
            );
        }
        const columns = COLUMNS.map(column => ({
            ...column,
            tasks: tasks.filter(task => task.status === column.key)
        }));
        const cancelledTasks = tasks.filter(task => task.status === "CANCELLED");

        return res.render("workflow_board.ejs", {
            integration,
            columns,
            cancelledTasks,
            users: userResult.rows,
            files: fileResult.rows,
            activities: activityResult.rows,
            progress,
            canManageDocuments: Number(integration.user_id) === Number(req.session.userId) || req.session.role === "admin",
            statuses: STATUSES,
            successMessage: req.flash("success")[0] || "",
            errorMessage: req.flash("error")[0] || ""
        });
    } catch (error) {
        console.error("GET /workflow_board:", error);
        return res.status(500).send("Gagal memuat Kanban integrasi.");
    }
});

router.post("/workflow/tasks/create", checkAuth, async (req, res) => {
    let client;
    const integrationId = Number(req.body.integrationId);
    try {
        const integration = await getIntegration(integrationId, req);
        if (!integration || integration.workflow_mode !== "task") return res.status(404).send("Integrasi tidak ditemukan.");

        const title = text(req.body.title, 200);
        const description = text(req.body.description, 2000);
        const category = text(req.body.category, 80) || "Integration";
        const priority = ["LOW", "NORMAL", "HIGH", "URGENT"].includes(req.body.priority) ? req.body.priority : "NORMAL";
        const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(req.body.dueDate || "") ? req.body.dueDate : null;
        const assignee = req.body.assignedTo ? Number(req.body.assignedTo) : null;
        if (!title) return flashError(req, res, "Nama task wajib diisi.", `/workflow_board?id=${integrationId}`);

        client = await db.connect();
        await client.query("BEGIN");
        const created = await client.query(
            `INSERT INTO integration_tasks
                (upload_document_id, title, description, category, priority, due_date, assigned_to_user_id, created_by_user_id, sort_order)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,
                (SELECT COALESCE(MAX(sort_order),0)+10 FROM integration_tasks WHERE upload_document_id=$1))
             RETURNING id`,
            [integrationId, title, description, category, priority, dueDate, assignee, req.session.userId]
        );
        await logActivity(client, created.rows[0].id, req.session.userId, "TASK_CREATED", "Task baru ditambahkan.");
        await client.query("COMMIT");
        req.flash("success", "Task berhasil ditambahkan.");
        return res.redirect(`/workflow_board?id=${integrationId}`);
    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});
        console.error("POST /workflow/tasks/create:", error);
        return flashError(req, res, "Gagal menambahkan task.", `/workflow_board?id=${integrationId}`);
    } finally {
        client?.release();
    }
});

router.post("/workflow/tasks/:id/update", checkAuth, async (req, res) => {
    let client;
    const taskId = Number(req.params.id);
    try {
        const task = await getTask(taskId, req);
        if (!task) return res.status(404).send("Task tidak ditemukan.");
        const status = STATUSES.includes(req.body.status) ? req.body.status : task.status;
        const priority = ["LOW", "NORMAL", "HIGH", "URGENT"].includes(req.body.priority) ? req.body.priority : task.priority;
        const assignedTo = req.body.assignedTo ? Number(req.body.assignedTo) : null;
        const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(req.body.dueDate || "") ? req.body.dueDate : null;
        const waitingReason = status === "WAITING" ? text(req.body.waitingReason, 1000) : null;
        const title = text(req.body.title, 200) || task.title;
        const description = text(req.body.description, 2000);
        const category = text(req.body.category, 80) || task.category;
        const isRequired = req.body.isRequired === "1";
        if (status === "WAITING" && !waitingReason) {
            return flashError(req, res, "Alasan menunggu wajib diisi ketika status Waiting.", `/workflow_board?id=${task.upload_document_id}`);
        }

        if (assignedTo !== null) {
            const userCheck = await db.query(
                "SELECT id FROM users WHERE id = $1 LIMIT 1",
                [assignedTo]
            );
            if (!userCheck.rows.length) {
                return flashError(req, res, "PIC yang dipilih tidak ditemukan.", `/workflow_board?id=${task.upload_document_id}`);
            }
        }

        client = await db.connect();
        await client.query("BEGIN");
        await client.query(
            `UPDATE integration_tasks
             SET title=$1, description=$2, category=$3, status=$4, priority=$5,
                 assigned_to_user_id=$6, due_date=$7, waiting_reason=$8,
                 is_required=$9, updated_at=CURRENT_TIMESTAMP
             WHERE id=$10`,
            [title, description, category, status, priority, assignedTo, dueDate, waitingReason, isRequired, taskId]
        );
        if (status !== task.status) await logActivity(client, taskId, req.session.userId, "STATUS_CHANGED", `Status: ${task.status} → ${status}`);
        if (
            title !== task.title ||
            description !== (task.description || "") ||
            category !== task.category ||
            priority !== task.priority ||
            String(assignedTo || "") !== String(task.assigned_to_user_id || "") ||
            String(dueDate || "") !== String(task.due_date || "").slice(0, 10) ||
            isRequired !== Boolean(task.is_required) ||
            waitingReason !== (task.waiting_reason || null)
        ) {
            await logActivity(client, taskId, req.session.userId, "TASK_UPDATED", "Detail, PIC, prioritas, tenggat, atau pengaturan task diperbarui.");
        }
        await client.query("COMMIT");
        req.flash("success", "Task berhasil diperbarui.");
        return res.redirect(`/workflow_board?id=${task.upload_document_id}`);
    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});
        console.error("POST /workflow/tasks/update:", error);
        return res.status(500).send("Gagal memperbarui task.");
    } finally {
        client?.release();
    }
});

router.post("/workflow/tasks/:id/delete", checkAuth, async (req, res) => {
    let client;
    const taskId = Number(req.params.id);
    try {
        const task = await getTask(taskId, req);
        if (!task) return res.status(404).send("Task tidak ditemukan.");
        client = await db.connect();
        await client.query("BEGIN");
        await client.query(
            "UPDATE integration_tasks SET status='CANCELLED', waiting_reason=NULL, updated_at=CURRENT_TIMESTAMP WHERE id=$1",
            [taskId]
        );
        await logActivity(client, taskId, req.session.userId, "TASK_CANCELLED", "Task dibatalkan dan dikeluarkan dari perhitungan progress.");
        await client.query("COMMIT");
        req.flash("success", "Task berhasil dibatalkan.");
        return res.redirect(`/workflow_board?id=${task.upload_document_id}`);
    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});
        console.error("POST /workflow/tasks/delete:", error);
        return res.status(500).send("Gagal menghapus task.");
    } finally {
        client?.release();
    }
});

router.post("/workflow/tasks/:id/attach", checkAuth, async (req, res) => {
    const taskId = Number(req.params.id);
    try {
        const task = await getTask(taskId, req);
        if (!task) return res.status(404).send("Task tidak ditemukan.");
        const documentId = Number(req.body.documentId);
        const document = await db.query(
            `SELECT id FROM uploaded_documents WHERE id=$1 AND upload_document_id=$2`,
            [documentId, task.upload_document_id]
        );
        if (!document.rows.length) return flashError(req, res, "Dokumen tidak ditemukan pada integrasi ini.", `/workflow_board?id=${task.upload_document_id}`);
        await db.query(
            `INSERT INTO integration_task_attachments (task_id, uploaded_document_id, created_by_user_id)
             VALUES ($1,$2,$3) ON CONFLICT (task_id, uploaded_document_id) DO NOTHING`,
            [taskId, documentId, req.session.userId]
        );
        await db.query(
            `INSERT INTO integration_task_activity (task_id,user_id,action,details)
             VALUES ($1,$2,'DOCUMENT_ATTACHED',$3)`,
            [taskId, req.session.userId, "Dokumen ditautkan sebagai evidence."]
        );
        req.flash("success", "Dokumen berhasil ditautkan ke task.");
        return res.redirect(`/workflow_board?id=${task.upload_document_id}`);
    } catch (error) {
        console.error("POST task attach:", error);
        return res.status(500).send("Gagal menautkan dokumen.");
    }
});

router.post("/workflow/tasks/:id/detach", checkAuth, async (req, res) => {
    const taskId = Number(req.params.id);
    try {
        const task = await getTask(taskId, req);
        if (!task) return res.status(404).send("Task tidak ditemukan.");
        await db.query(
            "DELETE FROM integration_task_attachments WHERE task_id=$1 AND uploaded_document_id=$2",
            [taskId, Number(req.body.documentId)]
        );
        await db.query(
            `INSERT INTO integration_task_activity (task_id,user_id,action,details)
             VALUES ($1,$2,'DOCUMENT_DETACHED',$3)`,
            [taskId, req.session.userId, "Dokumen dilepas dari task."]
        );
        req.flash("success", "Dokumen dilepas dari task.");
        return res.redirect(`/workflow_board?id=${task.upload_document_id}`);
    } catch (error) {
        console.error("POST task detach:", error);
        return res.status(500).send("Gagal melepas dokumen.");
    }
});

export default router;

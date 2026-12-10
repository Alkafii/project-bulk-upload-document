
<div class="form-group mb-0 mt-4">
    <label class="font-weight-bold d-block mb-2">
        Stage Availability
    </label>

    <div class="custom-control custom-switch">
        <input
            type="checkbox"
            class="custom-control-input"
            id="editIsActive<%= stage.id %>"
            name="isActive"
            value="true"
            <%= stage.is_active ? "checked" : "" %>
        >

        <label
            class="custom-control-label"
            for="editIsActive<%= stage.id %>"
        >
            <%= stage.is_active
                ? "Active — available for new integrations"
                : "Inactive — unavailable for new integrations" %>
        </label>
    </div>

    <small class="form-text text-muted">
        Turn this off to prevent this stage from being included in new workflow configurations.
    </small>
</div>




const id = Number(req.params.id);
const name = text(req.body.name, 150);
const stageOrder = Number(req.body.stageOrder);
const isActive = req.body.isActive === "true";






const currentStageResult = await client.query(
    `SELECT id, is_active
     FROM workflow_stages
     WHERE id = $1
     FOR UPDATE`,
    [id]
);

const currentStage = currentStageResult.rows[0];

if (currentStage.is_active && !isActive) {
    const activeCountResult = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM workflow_stages
         WHERE is_active = TRUE`
    );

    if (activeCountResult.rows[0].total <= 1) {
        throw new Error(
            "Minimal harus ada satu tahapan workflow yang aktif."
        );
    }
}






await client.query(
    `UPDATE workflow_stages
     SET name = $1,
         is_active = $2,
         updated_at = $3
     WHERE id = $4`,
    [
        name,
        isActive,
        getWIBTimestamp(),
        id
    ]
);
<div class="modal-footer">
    <button
        type="button"
        class="btn btn-light font-weight-bold text-secondary"
        data-dismiss="modal"
    >
        Cancel
    </button>

    <form id="deleteForm" action="/delete" method="POST">
        <input
            type="hidden"
            id="selectedIdsInput"
            name="id"
        >

        <button
            type="submit"
            id="<%= confirmId %>"
            class="btn btn-danger font-weight-bold"
        >
            <%= confirmLabel %>
        </button>
    </form>
</div>







const selectedIdsInput = $('#selectedIdsInput');

$btnBulkDelete.on('click', function(e) {
    e.preventDefault();

    const $checkedBoxes = $('.form-check-input.check:checked');

    $selectedList.empty();

    $checkedBoxes.each(function() {
        const name = $(this).data('name');
        $selectedList.append(`<li>${name}</li>`);
    });

    const selectedIds = $checkedBoxes.map(function() {
        return $(this).val();
    }).get().join(',');

    if (selectedIds) {
        selectedIdsInput.val(selectedIds);
        $('#deleteModal').modal('show');
    }
});









const idQuery = req.body.id;








<form action="/logout" method="POST">
    <button
        type="submit"
        class="sidebar-link sidebar-logout border-0 bg-transparent w-100 text-left"
    >
        <span>Sign Out</span>
    </button>
</form>











<div class="workflow-file-item">

    <div class="workflow-file-icon">
        <i class="fas fa-file-alt"></i>
    </div>

    <div class="workflow-file-information">

        <strong>
            <%= file.original_filename %>
        </strong>

        <small>
            <%= (
                Number(file.file_size) /
                (1024 * 1024)
            ).toFixed(2) %> MB
        </small>

        <a
            href="/view_file?documentId=<%= file.id %>"
            target="_blank"
            class="workflow-file-view"
        >
            <i class="fas fa-eye mr-1"></i>
            View Document
        </a>

    </div>

</div>







<div class="workflow-file-information">
    ...
</div>

<a
    href="/view_file?documentId=${encodeURIComponent(doc.id)}"
    target="_blank"
    class="workflow-file-view"
>
    View
</a>









<div class="workflow-file-information">

    <strong>
        ${escapeHTML(doc.document_name)}
    </strong>

    <small>
        ${escapeHTML(doc.original_filename)}
        · ${fileSize} MB
    </small>

    <a
        href="/view_file?documentId=${encodeURIComponent(doc.id)}"
        target="_blank"
        class="workflow-file-view"
    >
        <i class="fas fa-eye mr-1"></i>
        View Document
    </a>

</div>










.workflow-file-view {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    width: fit-content;
    margin-top: 7px;
    padding: 6px 10px;
    border: 1px solid #d5e6fa;
    border-radius: 7px;
    background: #fff;
    color: #1769c2;
    font-size: 10px;
    font-weight: 700;
    text-decoration: none;
}

.workflow-file-view:hover {
    border-color: #1769c2;
    background: #edf5ff;
    color: #075db8;
    text-decoration: none;
}

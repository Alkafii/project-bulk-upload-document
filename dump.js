
<%
    let initialAlertMessage = "";
    let initialAlertType = "";

    if (typeof errorMessage !== "undefined" && errorMessage) {
        initialAlertMessage = errorMessage;
        initialAlertType = "error";
    } else if (typeof warningMessage !== "undefined" && warningMessage) {
        initialAlertMessage = warningMessage;
        initialAlertType = "warning";
    } else if (typeof infoMessage !== "undefined" && infoMessage) {
        initialAlertMessage = infoMessage;
        initialAlertType = "info";
    } else if (typeof successMessage !== "undefined" && successMessage) {
        initialAlertMessage = successMessage;
        initialAlertType = "success";
    }

    const alertClasses = {
        success: "alert-success",
        error: "alert-danger",
        warning: "alert-warning",
        info: "alert-info"
    };

    const alertLabels = {
        success: "Success",
        error: "Error",
        warning: "Warning",
        info: "Information"
    };

    const alertClass = alertClasses[initialAlertType] || "alert-danger";
    const alertLabel = alertLabels[initialAlertType] || "";
%>

<div class="py-2 px-0 w-100">

    <div
        id="alertMessage"
        data-message="<%= initialAlertMessage %>"
        data-type="<%= initialAlertType %>"
        class="alert alert-dismissible fade show w-100 shadow-sm mb-3 <%= initialAlertMessage ? alertClass : 'd-none' %>"
        role="alert"
        aria-live="polite"
    >

        <strong id="alertText">
            <% if (initialAlertMessage) { %>
                <%= alertLabel %>:
                <%= initialAlertMessage %>
            <% } %>
        </strong>

        <button
            type="button"
            class="close"
            id="closeAlert"
            data-dismiss="alert"
            aria-label="Close"
        >
            <span aria-hidden="true">&times;</span>
        </button>

    </div>

</div>









return res.render("workflow_stages.ejs", {
    stages: result.rows,

    successMessage: req.flash("success")[0] || "",
    errorMessage: req.flash("error")[0] || "",
    warningMessage: req.flash("warning")[0] || "",
    infoMessage: req.flash("info")[0] || ""
});









return res.render("workflow_document_types.ejs", {
    documents: documentsResult.rows,
    stages: stagesResult.rows,

    successMessage: req.flash("success")[0] || "",
    errorMessage: req.flash("error")[0] || "",
    warningMessage: req.flash("warning")[0] || "",
    infoMessage: req.flash("info")[0] || ""
});

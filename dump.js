<%
    let initialAlertMessage = "";
    let initialAlertType = "";

    if (typeof errorMessage !== "undefined" && errorMessage) {
        initialAlertMessage = errorMessage;
        initialAlertType = "error";
    } else if (typeof successMessage !== "undefined" && successMessage) {
        initialAlertMessage = successMessage;
        initialAlertType = "success";
    }

    const alertClass = initialAlertType === "success"
        ? "alert-success"
        : "alert-danger";
%>

<div class="py-2 px-0 w-100">

    <div
        id="alertMessage"
        data-message="<%= initialAlertMessage %>"
        data-type="<%= initialAlertType %>"
        class="alert alert-dismissible fade show w-100 text-center shadow-sm mb-3 <%= initialAlertMessage ? alertClass : 'd-none' %>"
        role="alert"
        aria-live="polite"
    >

        <strong id="alertText"><%= initialAlertMessage %></strong>

        <button
            type="button"
            class="close"
            id="closeAlert"
            aria-label="Close"
        >
            <span aria-hidden="true">&times;</span>
        </button>

    </div>

</div>




createPageBtn("‹", currentModalPage - 1, currentModalPage === 1, false)



createPageBtn("›", currentModalPage + 1, currentModalPage === totalPages, false)

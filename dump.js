<form id="editForm" action="/update_data?id=<%= integration.id %>" method="POST" enctype="multipart/form-data" data-allowed-extensions='<%= JSON.stringify(allowedExtensions.map(ext => ext.slice(1))) %>' data-max-file-size="<%= maxMB * 1024 * 1024 %>" data-max-total-size="<%= maxTotalMB * 1024 * 1024 %>" data-max-files="<%= maxFiles %>" data-allowed-format-label="<%= allowedFormatLabel %>" data-upload-messages='<%= JSON.stringify(uploadMessages) %>'>

    <input type="hidden" name="_csrf" value="<%= csrfToken %>">

    <!-- Menyimpan data integrasi yang sudah ada -->
    <input
        type="hidden"
        name="institutionName"
        value="<%= integration.name %>"
    >

    <input
        type="hidden"
        name="integrationType"
        value="<%= integration.api_name %>"
    >

    <!-- Lanjutkan dengan card Current Documents -->

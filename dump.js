
function addFiles(files) {
    for (const file of Array.from(files || [])) {
        const ext = file.name.split('.').pop().toLowerCase();

        if (!allowed.includes(ext)) {
            showAlertMessage(
                'Format file tidak didukung: ' + file.name,
                'error'
            );
            continue;
        }

        if (file.size > maxFile) {
            showAlertMessage(
                'Ukuran file terlalu besar: ' + file.name,
                'error'
            );
            continue;
        }

        if (added.length >= maxFiles) {
            showAlertMessage(
                'Maksimal ' + maxFiles + ' file.',
                'error'
            );
            break;
        }

        if (getAddedTotalSize() + file.size > maxTotal) {
            showAlertMessage(
                'Total ukuran file melebihi batas.',
                'error'
            );
            break;
        }

        added.push({
            file,
            name: nameOf(file)
        });
    }

    input.value = '';
    render();
}






if (replacements.length > maxFiles) {
    showAlertMessage(
        "Maksimal " + maxFiles + " file pengganti.",
        "error"
    );
    return;
}

const replacementSize = replacements.reduce(
    function(total, fileInput) {
        return total + fileInput.files[0].size;
    },
    0
);

if (replacementSize > maxTotal) {
    showAlertMessage(
        "Total ukuran file pengganti melebihi batas.",
        "error"
    );
    return;
}

if (replacements.some(function(fileInput) {
    return fileInput.files[0].size > maxFile;
})) {
    showAlertMessage(
        "Ukuran salah satu file pengganti melebihi batas.",
        "error"
    );
    return;
}







if (added.some(function(item) {
    return !item.name.trim();
})) {
    showAlertMessage(
        "Nama dokumen baru tidak boleh kosong.",
        "error"
    );
    return;
}

if (added.length > maxFiles) {
    showAlertMessage(
        "Maksimal " + maxFiles + " dokumen baru.",
        "error"
    );
    return;
}

if (getAddedTotalSize() > maxTotal) {
    showAlertMessage(
        "Total ukuran dokumen baru melebihi batas.",
        "error"
    );
    return;
}




for (const docName of documentNames) {
    if (!docName) {
        throw new Error(getUploadMessage("emptyDocumentName"));
    }
}



for (const name of newNames) {
    if (!name) {
        throw new Error(getUploadMessage("emptyDocumentName"));
    }
}



invalidFileContent:
    "Isi file tidak sesuai dengan format yang digunakan."
    
    
    
    
if (!validSignature) {
    throw new Error(
        getUploadMessage("invalidFileContent")
    );
}

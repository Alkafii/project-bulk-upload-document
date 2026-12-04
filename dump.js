import {
    getIntegrationWorkflowProgress
} from "../services/workflowService.js";




const workflowProgress =
    await getIntegrationWorkflowProgress(id);
    
    
    




return res.render("read_data.ejs", {
    integration,
    workflowProgress,
    totalDocuments,
    totalSize,
    documentsHTML,
    paginationHTML,
    successMessage: req.flash("success")[0] || "",
    errorMessage: req.flash("error")[0] || ""
});







node --check routes/documentRoutes.js
node --check services/workflowService.js

http://localhost:3000/read_data?id=147
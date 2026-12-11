import express from "express";

import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import documentRoutes from "./documentRoutes.js";
import taskWorkflowRoutes from "./taskWorkflowRoutes.js";
import apiRoutes from "./apiRoutes.js";
import uploadConfigRoutes from "./uploadConfigRoutes.js";
import workflowConfigRoutes from "./workflowConfigRoutes.js";
import workflowDocumentTypeRoutes from "./workflowDocumentTypeRoutes.js";

const router = express.Router();

router.use(authRoutes);
router.use(dashboardRoutes);
router.use(taskWorkflowRoutes);
router.use(documentRoutes);
router.use(apiRoutes);
router.use(uploadConfigRoutes);
router.use(workflowConfigRoutes);
router.use(workflowDocumentTypeRoutes);

export default router;

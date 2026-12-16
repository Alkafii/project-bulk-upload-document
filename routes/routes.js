import express from "express";

import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import uploadRoutes from "./uploadRoutes.js";
import readRoutes from "./readRoutes.js";
import downloadRoutes from "./downloadRoutes.js";
import editRoutes from "./editRoutes.js";
import deleteRoutes from "./deleteRoutes.js";
import apiRoutes from "./apiRoutes.js";
import uploadConfigRoutes from "./uploadConfigRoutes.js";
import workflowConfigRoutes from "./workflowConfigRoutes.js";
import workflowDocumentTypeRoutes from "./workflowDocumentTypeRoutes.js";

const router = express.Router();

router.use(authRoutes);
router.use(dashboardRoutes);
router.use(uploadRoutes);
router.use(readRoutes);
router.use(downloadRoutes);
router.use(editRoutes);
router.use(deleteRoutes);
router.use(apiRoutes);
router.use(uploadConfigRoutes);
router.use(workflowConfigRoutes);
router.use(workflowDocumentTypeRoutes);

export default router;

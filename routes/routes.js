import express from "express";

import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import documentRoutes from "./documentRoutes.js";
import apiRoutes from "./apiRoutes.js";
import uploadConfigRoutes from "./uploadConfigRoutes.js";

const router = express.Router();

router.use(authRoutes);

router.use(dashboardRoutes);

router.use(documentRoutes);

router.use(apiRoutes);

router.use(uploadConfigRoutes);

export default router;
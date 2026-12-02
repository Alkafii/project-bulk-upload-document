import express from "express";

import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import documentRoutes from "./documentRoutes.js";
import apiRoutes from "./apiRoutes.js";
import uploadConfigRoutes from "./uploadConfigRoutes.js";

const router = express.Router();

// Authentication
router.use(authRoutes);

// Dashboard
router.use(dashboardRoutes);

// Document management
router.use(documentRoutes);

// API Name management
router.use(apiRoutes);

// Upload configuration
router.use(uploadConfigRoutes);

export default router;

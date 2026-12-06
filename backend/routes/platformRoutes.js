import express from "express";
import protect from "../middleware/authMiddleware.js";
import superAdminOnly from "../middleware/superAdminMiddleware.js";
import { getStats, listUsers, updateUser, createUser } from "../controllers/platformController.js";

const router = express.Router();
router.use(protect, superAdminOnly);

router.get("/stats", getStats);
router.get("/users", listUsers);
router.post("/users", createUser);
router.patch("/users/:id", updateUser);

export default router;

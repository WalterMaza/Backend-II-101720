import { Router } from "express";

import {
  createTicket,
  getTicketById,
  getTickets,
  getMyTickets,
  cancelTicket
} from "../controllers/ticket.controller.js";

import { authenticateJWT } from "../middlewares/auth.middleware.js";
import { authorizeRoles } from "../middlewares/authorization.middleware.js";

const router = Router();

// Autenticado - ver mis tickets (debe ir antes de /:id)
router.get("/my/tickets", authenticateJWT, getMyTickets);

// Público
router.get("/", getTickets);
router.get("/:id", getTicketById);

// Usuario autenticado - crear ticket
router.post(
  "/",
  authenticateJWT,
  authorizeRoles("user", "organizer", "admin"),
  createTicket
);

// Dueño del ticket o admin - cancelar ticket
router.patch(
  "/:id/cancel",
  authenticateJWT,
  authorizeRoles("user", "organizer", "admin"),
  cancelTicket
);

export default router;
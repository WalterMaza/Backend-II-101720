import { Router } from "express";
import { register, login, getCurrentUser, logout } from "../controllers/sessions.controller.js"
import { authMiddleware } from "../middlewares/auth.middleware.js"

const router = Router()

//de la clase anterior 2 - register
router.post("/register", register)

//para la clase 3 - login
router.post("/login", login)
router.get("/current", authMiddleware, getCurrentUser)
router.post("/logout", logout)


export default router


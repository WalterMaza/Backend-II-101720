import { verifyToken } from "../utils/jwt.js"

export const authMiddleware =
(req, res, next) => {

    try {

        const token = req.cookies.nuestra_cookie
        // console.log("log de token", req.cookies.nuestra_cookie)
            

        if (!token) {

            return res.status(401).json({
                status: 'error',
                message: 'No autenticado'
            })

        }

        const decoded =
            verifyToken(token)

        req.user = decoded

        next()

    } catch (error) {
        console.log("log de error", error)

        return res.status(401).json({
            status: 'error',
            message:
            'Token inválido o expirado'
        })

    }

}
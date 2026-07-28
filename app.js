import express from 'express'
import dotenv from "dotenv";
import eventsRouter from './src/routes/events.routes.js'
import sessionsRouter from "./src/routes/sessions.routes.js";
import { connectDB } from "./src/config/database.js";
const app = express()

dotenv.config();

app.use(express.json());

connectDB();

app.use("/api/sessions", sessionsRouter);
app.use('/api/events', eventsRouter)

app.listen(8080, () => {
  console.log('Servidor escuchando en el puerto 8080')
})

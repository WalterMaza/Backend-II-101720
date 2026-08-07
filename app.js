import express from 'express'
import 'dotenv/config';
import cookieParser from 'cookie-parser';
import { connectDB } from './src/config/database.js'
import sessionsRouter from './src/routes/sessions.routes.js'
// import usersRouter from './src/routes/users.routes.js'
// import eventsRouter from './src/routes/events.routes.js'
// import ticketsRouter from './src/routes/tickets.routes.js'

const PORT = process.env.PORT
const app = express()

app.use(express.json())
app.use(cookieParser())

connectDB()

app.use('/api/sessions', sessionsRouter)
// app.use('/api/users', usersRouter)
// app.use('/api/events', eventsRouter)
// app.use('/api/tickets', ticketsRouter)

app.listen(PORT, () => {
  console.log('Servidor escuchando en el puerto', PORT)
})
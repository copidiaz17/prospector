import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
dotenv.config()

import './database.js'
import busquedaRouter from './routes/busqueda.js'
import prospectosRouter from './routes/prospectos.js'

const app = express()
const PORT = process.env.PORT || 3010

app.use(cors())
app.use(express.json())

app.use('/api/busquedas', busquedaRouter)
app.use('/api/prospectos', prospectosRouter)

app.get('/api/health', (_, res) => res.json({ ok: true }))

app.listen(PORT, () => console.log(`Prospector backend corriendo en puerto ${PORT}`))

import { Router } from 'express'
import db from '../database.js'
import { scrapearGoogleMaps } from '../services/scraper.js'
import { generarMensaje } from '../services/claude.js'

const router = Router()

// Listar todas las búsquedas
router.get('/', (req, res) => {
  const busquedas = db.prepare(`
    SELECT b.*, COUNT(p.id) as total_prospectos
    FROM busquedas b
    LEFT JOIN prospectos p ON p.busqueda_id = b.id
    GROUP BY b.id
    ORDER BY b.creado_en DESC
  `).all()
  res.json(busquedas)
})

// Obtener una búsqueda con sus prospectos
router.get('/:id', (req, res) => {
  const busqueda = db.prepare('SELECT * FROM busquedas WHERE id = ?').get(req.params.id)
  if (!busqueda) return res.status(404).json({ error: 'No encontrada' })
  const prospectos = db.prepare('SELECT * FROM prospectos WHERE busqueda_id = ? ORDER BY id').all(req.params.id)
  res.json({ ...busqueda, prospectos })
})

// Iniciar nueva búsqueda con SSE (Server-Sent Events para progreso en tiempo real)
router.post('/', async (req, res) => {
  const { rubro, ciudad, sistema, descripcion_sistema, max_resultados = 20 } = req.body

  if (!rubro || !ciudad || !sistema) {
    return res.status(400).json({ error: 'Rubro, ciudad y sistema son obligatorios' })
  }

  // Crear registro de búsqueda
  const busquedaId = db.prepare(`
    INSERT INTO busquedas (rubro, ciudad, sistema, descripcion_sistema, estado)
    VALUES (?, ?, ?, ?, 'buscando')
  `).run(rubro, ciudad, sistema, descripcion_sistema || '').lastInsertRowid

  // Configurar SSE
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  const enviar = (tipo, data) => {
    res.write(`data: ${JSON.stringify({ tipo, ...data })}\n\n`)
  }

  enviar('inicio', { busquedaId, mensaje: `Buscando ${rubro} en ${ciudad}...` })

  try {
    const insertarProspecto = db.prepare(`
      INSERT INTO prospectos (busqueda_id, nombre, direccion, telefono, sitio_web, calificacion, total_resenas, mensaje_whatsapp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const resultados = await scrapearGoogleMaps({
      rubro,
      ciudad,
      maxResultados: parseInt(max_resultados),
      onProgreso: async (prospecto, total) => {
        // Generar mensaje con Claude
        let mensaje = ''
        try {
          mensaje = await generarMensaje({ prospecto, sistema, descripcionSistema: descripcion_sistema, rubro })
        } catch {
          mensaje = `Hola ${prospecto.nombre}, te contactamos para ofrecerte ${sistema}, un sistema de gestión que puede ayudarles a optimizar su negocio. ¿Tienen unos minutos para charlar?`
        }

        const result = insertarProspecto.run(
          busquedaId,
          prospecto.nombre,
          prospecto.direccion,
          prospecto.telefono,
          prospecto.sitio_web,
          prospecto.calificacion,
          prospecto.total_resenas,
          mensaje
        )

        enviar('prospecto', {
          id: result.lastInsertRowid,
          ...prospecto,
          mensaje_whatsapp: mensaje,
          total,
        })
      },
    })

    // Actualizar búsqueda como completada
    db.prepare(`
      UPDATE busquedas SET estado = 'completada', total_encontrados = ? WHERE id = ?
    `).run(resultados.length, busquedaId)

    enviar('fin', { total: resultados.length, busquedaId })

  } catch (err) {
    db.prepare("UPDATE busquedas SET estado = 'error' WHERE id = ?").run(busquedaId)
    enviar('error', { mensaje: err.message })
  }

  res.end()
})

// Eliminar búsqueda
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM prospectos WHERE busqueda_id = ?').run(req.params.id)
  db.prepare('DELETE FROM busquedas WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

export default router

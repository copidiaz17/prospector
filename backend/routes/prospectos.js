import { Router } from 'express'
import db from '../database.js'
import ExcelJS from 'exceljs'

const router = Router()

// Actualizar estado o notas de un prospecto
router.patch('/:id', (req, res) => {
  const { estado, notas, mensaje_whatsapp } = req.body
  const campos = []
  const valores = []

  if (estado) { campos.push('estado = ?'); valores.push(estado) }
  if (notas !== undefined) { campos.push('notas = ?'); valores.push(notas) }
  if (mensaje_whatsapp) { campos.push('mensaje_whatsapp = ?'); valores.push(mensaje_whatsapp) }

  if (campos.length === 0) return res.status(400).json({ error: 'Nada para actualizar' })

  valores.push(req.params.id)
  db.prepare(`UPDATE prospectos SET ${campos.join(', ')} WHERE id = ?`).run(...valores)
  res.json({ ok: true })
})

// Exportar a Excel una búsqueda completa
router.get('/exportar/:busquedaId', async (req, res) => {
  const busqueda = db.prepare('SELECT * FROM busquedas WHERE id = ?').get(req.params.busquedaId)
  if (!busqueda) return res.status(404).json({ error: 'No encontrada' })

  const prospectos = db.prepare('SELECT * FROM prospectos WHERE busqueda_id = ? ORDER BY id').all(req.params.busquedaId)

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Prospectos')

  sheet.columns = [
    { header: 'Nombre', key: 'nombre', width: 35 },
    { header: 'Teléfono', key: 'telefono', width: 20 },
    { header: 'Dirección', key: 'direccion', width: 40 },
    { header: 'Sitio Web', key: 'sitio_web', width: 30 },
    { header: 'Calificación', key: 'calificacion', width: 12 },
    { header: 'Reseñas', key: 'total_resenas', width: 12 },
    { header: 'Mensaje WhatsApp', key: 'mensaje_whatsapp', width: 60 },
    { header: 'Estado', key: 'estado', width: 15 },
    { header: 'Notas', key: 'notas', width: 30 },
  ]

  // Estilo del header
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } }

  prospectos.forEach(p => {
    const row = sheet.addRow(p)
    // Color según estado
    const colores = { contactado: 'FFD1FAE5', interesado: 'FFBFDBFE', descartado: 'FFFEE2E2', pendiente: 'FFFFFFFF' }
    row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colores[p.estado] || 'FFFFFFFF' } }
    row.getCell('mensaje_whatsapp').alignment = { wrapText: true }
  })

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="prospectos_${busqueda.rubro}_${busqueda.ciudad}.xlsx"`)

  await workbook.xlsx.write(res)
  res.end()
})

export default router

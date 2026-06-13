import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function generarMensaje({ prospecto, sistema, descripcionSistema, rubro }) {
  const prompt = `Sos un vendedor amigable y profesional de sistemas de gestión para negocios en Argentina.

Tu tarea es escribir un mensaje de WhatsApp corto y personalizado para ofrecerle el sistema "${sistema}" a este negocio:

Nombre del negocio: ${prospecto.nombre}
Rubro: ${rubro}
Dirección: ${prospecto.direccion || 'no disponible'}
${prospecto.calificacion ? `Calificación en Google: ${prospecto.calificacion} estrellas` : ''}
${descripcionSistema ? `Descripción del sistema: ${descripcionSistema}` : ''}

Escribí un mensaje de WhatsApp que:
- Sea corto (máximo 5 líneas)
- Arranque mencionando el nombre del negocio
- Explique brevemente qué hace el sistema y por qué les sirve a ellos específicamente
- Termine con una pregunta o llamado a la acción
- Use lenguaje informal pero profesional (argentino)
- NO uses emojis en exceso (máximo 2)
- NO suenes a spam o mensaje masivo

Devolvé SOLO el mensaje, sin explicaciones ni comillas.`

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 300,
    messages: [{ role: 'user', content: prompt }],
  })

  return response.content[0].text.trim()
}

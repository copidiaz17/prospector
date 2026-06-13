import { chromium } from 'playwright'

export async function scrapearGoogleMaps({ rubro, ciudad, maxResultados = 30, onProgreso }) {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    locale: 'es-AR',
  })
  const page = await context.newPage()

  const query = `${rubro} en ${ciudad} Argentina`
  const url = `https://www.google.com/maps/search/${encodeURIComponent(query)}`

  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 })
    await page.waitForTimeout(2000)

    // Aceptar cookies si aparece
    const btnCookies = page.locator('button:has-text("Aceptar todo"), button:has-text("Accept all")')
    if (await btnCookies.count() > 0) {
      await btnCookies.first().click()
      await page.waitForTimeout(1000)
    }

    const resultados = []
    const procesados = new Set()

    // Scroll en el panel de resultados para cargar más
    const panelSelector = '[role="feed"]'
    await page.waitForSelector(panelSelector, { timeout: 10000 }).catch(() => {})

    let intentos = 0
    while (resultados.length < maxResultados && intentos < 15) {
      // Obtener todos los items actuales
      const items = await page.locator('[role="feed"] > div > div').all()

      for (const item of items) {
        if (resultados.length >= maxResultados) break

        try {
          const enlace = item.locator('a[href*="maps/place"]').first()
          if (await enlace.count() === 0) continue

          const href = await enlace.getAttribute('href')
          if (!href || procesados.has(href)) continue
          procesados.add(href)

          // Nombre del negocio
          const nombre = await item.locator('[class*="fontHeadlineSmall"], .qBF1Pd').first().textContent().catch(() => '')
          if (!nombre?.trim()) continue

          // Click para ver detalles
          await enlace.click()
          await page.waitForTimeout(2000)

          // Extraer datos del panel de detalle
          const detalle = await page.evaluate(() => {
            const getText = (sel) => document.querySelector(sel)?.textContent?.trim() || ''
            const getAttr = (sel, attr) => document.querySelector(sel)?.getAttribute(attr) || ''

            // Dirección
            const direccion = getText('[data-item-id="address"] .Io6YTe') ||
              getText('button[data-item-id="address"]')

            // Teléfono
            const telefono = getText('[data-item-id^="phone"] .Io6YTe') ||
              getText('button[data-item-id^="phone:tel"] .Io6YTe')

            // Sitio web
            const sitioWeb = getAttr('a[data-item-id="authority"]', 'href') ||
              getText('a[data-item-id="authority"]')

            // Calificación
            const calificacion = getText('.F7nice span[aria-hidden]') ||
              getText('.ceNzKf')

            // Total reseñas
            const resenas = getText('.F7nice span[aria-label*="reseña"]') ||
              getText('.UY7F9')

            return { direccion, telefono, sitioWeb, calificacion, resenas }
          })

          const prospecto = {
            nombre: nombre.trim(),
            direccion: detalle.direccion || '',
            telefono: detalle.telefono || '',
            sitio_web: detalle.sitioWeb || '',
            calificacion: detalle.calificacion || '',
            total_resenas: detalle.resenas || '',
          }

          resultados.push(prospecto)

          if (onProgreso) onProgreso(prospecto, resultados.length)

          // Volver a la lista
          await page.goBack({ waitUntil: 'networkidle' }).catch(() => {})
          await page.waitForTimeout(1500)

        } catch {
          continue
        }
      }

      // Scroll para cargar más resultados
      await page.evaluate((sel) => {
        const panel = document.querySelector(sel)
        if (panel) panel.scrollTop += 2000
      }, panelSelector)

      await page.waitForTimeout(2000)
      intentos++
    }

    return resultados

  } finally {
    await browser.close()
  }
}

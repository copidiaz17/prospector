<template>
  <div class="max-w-2xl mx-auto">
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-800">Nueva búsqueda</h1>
      <p class="text-gray-500 text-sm mt-1">Playwright va a buscar en Google Maps y Claude va a generar mensajes personalizados</p>
    </div>

    <!-- Formulario -->
    <div v-if="!buscando" class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
      <form @submit.prevent="iniciarBusqueda" class="space-y-5">
        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1.5">Rubro a buscar</label>
          <input v-model="form.rubro" type="text" required
            placeholder="Ej: restaurante, lubricentro, panadería, peluquería..."
            class="w-full border border-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800" />
        </div>

        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1.5">Ciudad</label>
          <input v-model="form.ciudad" type="text" required
            placeholder="Ej: Santiago del Estero, Tucumán, Córdoba..."
            class="w-full border border-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800" />
        </div>

        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1.5">Sistema que ofrecés</label>
          <input v-model="form.sistema" type="text" required
            placeholder="Ej: CEKETO, Sistema de Lubricentro, EscuelaViva..."
            class="w-full border border-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800" />
        </div>

        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1.5">
            Descripción del sistema
            <span class="text-gray-400 font-normal">(ayuda a Claude a personalizar mejor el mensaje)</span>
          </label>
          <textarea v-model="form.descripcion_sistema" rows="3"
            placeholder="Ej: Sistema de gestión para restaurantes que incluye POS, pedidos online, inventario y reportes..."
            class="w-full border border-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 resize-none" />
        </div>

        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1.5">
            Máximo de resultados
            <span class="text-gray-400 font-normal">(más resultados = más tiempo y costo de API)</span>
          </label>
          <select v-model="form.max_resultados"
            class="w-full border border-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800">
            <option value="10">10 negocios (~$0.10 de API)</option>
            <option value="20" selected>20 negocios (~$0.20 de API)</option>
            <option value="30">30 negocios (~$0.30 de API)</option>
            <option value="50">50 negocios (~$0.50 de API)</option>
          </select>
        </div>

        <button type="submit"
          class="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold text-lg hover:bg-blue-700 transition">
          Iniciar búsqueda con IA
        </button>
      </form>
    </div>

    <!-- Progreso en tiempo real -->
    <div v-else class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
      <div class="flex items-center gap-3 mb-6">
        <div class="animate-spin text-2xl">⚙️</div>
        <div>
          <h3 class="font-bold text-gray-800">Buscando {{ form.rubro }} en {{ form.ciudad }}...</h3>
          <p class="text-sm text-gray-500">Playwright navega Google Maps · Claude genera mensajes</p>
        </div>
      </div>

      <!-- Log en tiempo real -->
      <div class="bg-gray-50 rounded-xl p-4 space-y-2 max-h-96 overflow-y-auto mb-6" ref="logRef">
        <div v-for="(item, i) in log" :key="i"
          class="flex items-start gap-3 text-sm animate-fadeIn">
          <span class="text-green-500 mt-0.5 flex-shrink-0">✓</span>
          <div>
            <span class="font-semibold text-gray-800">{{ item.nombre }}</span>
            <span v-if="item.telefono" class="text-gray-500 ml-2">{{ item.telefono }}</span>
            <p class="text-gray-400 text-xs mt-0.5 line-clamp-2">{{ item.mensaje }}</p>
          </div>
        </div>
        <div v-if="!terminado" class="flex items-center gap-2 text-gray-400 text-sm">
          <span class="animate-pulse">●</span> Buscando más resultados...
        </div>
      </div>

      <div v-if="terminado" class="text-center">
        <div class="text-4xl mb-2">🎉</div>
        <h3 class="font-bold text-gray-800 text-lg mb-1">¡Búsqueda completada!</h3>
        <p class="text-gray-500 mb-5">Se encontraron {{ log.length }} negocios con mensajes personalizados</p>
        <router-link :to="`/busqueda/${busquedaId}`"
          class="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition">
          Ver todos los prospectos →
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const form = ref({
  rubro: '',
  ciudad: '',
  sistema: '',
  descripcion_sistema: '',
  max_resultados: 20,
})
const buscando = ref(false)
const terminado = ref(false)
const log = ref([])
const busquedaId = ref(null)
const logRef = ref(null)

async function iniciarBusqueda() {
  buscando.value = true
  terminado.value = false
  log.value = []

  const eventSource = new EventSource(
    `/api/busquedas?` + new URLSearchParams({ _dummy: Date.now() })
  )

  // Usamos fetch para POST con SSE
  const response = await fetch('/api/busquedas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(form.value),
  })

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    const text = decoder.decode(value)
    const lines = text.split('\n')

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      try {
        const data = JSON.parse(line.slice(6))

        if (data.tipo === 'inicio') {
          busquedaId.value = data.busquedaId
        } else if (data.tipo === 'prospecto') {
          log.value.push({
            nombre: data.nombre,
            telefono: data.telefono,
            mensaje: data.mensaje_whatsapp,
          })
          await nextTick()
          if (logRef.value) logRef.value.scrollTop = logRef.value.scrollHeight
        } else if (data.tipo === 'fin') {
          terminado.value = true
        } else if (data.tipo === 'error') {
          alert('Error: ' + data.mensaje)
          buscando.value = false
        }
      } catch {}
    }
  }
}
</script>

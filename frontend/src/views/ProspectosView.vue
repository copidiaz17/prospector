<template>
  <div>
    <!-- Header -->
    <div class="flex items-start justify-between mb-6" v-if="busqueda">
      <div>
        <div class="flex items-center gap-2 text-sm text-gray-400 mb-1">
          <router-link to="/" class="hover:text-blue-600">← Mis búsquedas</router-link>
        </div>
        <h1 class="text-2xl font-bold text-gray-800 capitalize">{{ busqueda.rubro }} en {{ busqueda.ciudad }}</h1>
        <p class="text-gray-500 text-sm mt-1">Sistema: <strong>{{ busqueda.sistema }}</strong> · {{ prospectos.length }} prospectos encontrados</p>
      </div>
      <button @click="exportarExcel"
        class="flex items-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-green-700 transition text-sm">
        📊 Exportar Excel
      </button>
    </div>

    <!-- Filtros -->
    <div class="flex gap-2 mb-5 flex-wrap">
      <button v-for="est in estados" :key="est.valor"
        @click="filtroEstado = est.valor"
        :class="filtroEstado === est.valor ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'"
        class="px-4 py-2 rounded-full text-sm font-medium transition">
        {{ est.label }} ({{ contarPorEstado(est.valor) }})
      </button>
    </div>

    <!-- Lista de prospectos -->
    <div class="space-y-3">
      <div v-for="p in prospectosFiltrados" :key="p.id"
        class="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div class="flex items-start justify-between gap-4">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-3 mb-2">
              <h3 class="font-bold text-gray-800 text-lg">{{ p.nombre }}</h3>
              <span v-if="p.calificacion" class="text-yellow-500 text-sm">⭐ {{ p.calificacion }}</span>
              <select v-model="p.estado" @change="actualizarEstado(p)"
                :class="estadoClase(p.estado)"
                class="ml-auto text-xs font-semibold px-3 py-1 rounded-full border-0 cursor-pointer">
                <option value="pendiente">Pendiente</option>
                <option value="contactado">Contactado</option>
                <option value="interesado">Interesado</option>
                <option value="descartado">Descartado</option>
              </select>
            </div>

            <div class="flex flex-wrap gap-4 text-sm text-gray-500 mb-3">
              <span v-if="p.direccion">📍 {{ p.direccion }}</span>
              <a v-if="p.telefono" :href="`https://wa.me/${limpiarTel(p.telefono)}`" target="_blank"
                class="text-green-600 hover:text-green-700 font-medium flex items-center gap-1">
                💬 {{ p.telefono }}
              </a>
              <a v-if="p.sitio_web" :href="p.sitio_web" target="_blank"
                class="text-blue-500 hover:text-blue-700">
                🌐 Sitio web
              </a>
            </div>

            <!-- Mensaje WhatsApp -->
            <div class="bg-green-50 border border-green-100 rounded-lg p-3">
              <div class="flex items-center justify-between mb-1">
                <span class="text-xs font-semibold text-green-700">Mensaje WhatsApp generado por IA</span>
                <button @click="copiarMensaje(p)" class="text-xs text-green-600 hover:text-green-800 font-medium">
                  {{ p.copiado ? '✓ Copiado' : 'Copiar' }}
                </button>
              </div>
              <p class="text-sm text-gray-700 whitespace-pre-wrap">{{ p.mensaje_whatsapp }}</p>
            </div>

            <!-- Notas -->
            <div class="mt-3">
              <input v-model="p.notas" @blur="actualizarNotas(p)"
                placeholder="Agregar nota..."
                class="w-full text-sm text-gray-500 border-0 border-b border-gray-100 focus:outline-none focus:border-blue-300 py-1 bg-transparent" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="prospectosFiltrados.length === 0" class="text-center py-16 text-gray-400">
      No hay prospectos con este estado
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import axios from 'axios'

const route = useRoute()
const busqueda = ref(null)
const prospectos = ref([])
const filtroEstado = ref('todos')

const estados = [
  { valor: 'todos', label: 'Todos' },
  { valor: 'pendiente', label: 'Pendiente' },
  { valor: 'contactado', label: 'Contactado' },
  { valor: 'interesado', label: 'Interesado' },
  { valor: 'descartado', label: 'Descartado' },
]

onMounted(async () => {
  const { data } = await axios.get(`/api/busquedas/${route.params.id}`)
  busqueda.value = data
  prospectos.value = data.prospectos.map(p => ({ ...p, copiado: false }))
})

const prospectosFiltrados = computed(() =>
  filtroEstado.value === 'todos'
    ? prospectos.value
    : prospectos.value.filter(p => p.estado === filtroEstado.value)
)

function contarPorEstado(estado) {
  if (estado === 'todos') return prospectos.value.length
  return prospectos.value.filter(p => p.estado === estado).length
}

async function actualizarEstado(p) {
  await axios.patch(`/api/prospectos/${p.id}`, { estado: p.estado })
}

async function actualizarNotas(p) {
  await axios.patch(`/api/prospectos/${p.id}`, { notas: p.notas })
}

async function copiarMensaje(p) {
  await navigator.clipboard.writeText(p.mensaje_whatsapp)
  p.copiado = true
  setTimeout(() => { p.copiado = false }, 2000)
}

function limpiarTel(tel) {
  return tel.replace(/\D/g, '')
}

function estadoClase(estado) {
  const clases = {
    pendiente: 'bg-gray-100 text-gray-600',
    contactado: 'bg-blue-100 text-blue-700',
    interesado: 'bg-green-100 text-green-700',
    descartado: 'bg-red-100 text-red-600',
  }
  return clases[estado] || 'bg-gray-100 text-gray-600'
}

function exportarExcel() {
  window.open(`/api/prospectos/exportar/${route.params.id}`, '_blank')
}
</script>

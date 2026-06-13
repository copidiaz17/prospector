<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-800">Mis búsquedas</h1>
        <p class="text-gray-500 text-sm mt-1">Historial de prospectos generados con IA</p>
      </div>
      <router-link to="/nueva-busqueda"
        class="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition">
        + Nueva búsqueda
      </router-link>
    </div>

    <div v-if="cargando" class="text-center py-16 text-gray-400">Cargando...</div>

    <div v-else-if="busquedas.length === 0"
      class="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-gray-200">
      <div class="text-5xl mb-4">🎯</div>
      <h3 class="text-lg font-semibold text-gray-700 mb-2">Todavía no hiciste ninguna búsqueda</h3>
      <p class="text-gray-400 mb-6">Buscá negocios de cualquier rubro en cualquier ciudad y generá mensajes personalizados con IA</p>
      <router-link to="/nueva-busqueda"
        class="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
        Hacer mi primera búsqueda
      </router-link>
    </div>

    <div v-else class="grid gap-4">
      <div v-for="b in busquedas" :key="b.id"
        class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center justify-between hover:shadow-md transition">
        <div class="flex items-center gap-4">
          <div class="bg-blue-100 text-blue-700 rounded-xl p-3 text-2xl">🔍</div>
          <div>
            <h3 class="font-semibold text-gray-800 text-lg capitalize">{{ b.rubro }} en {{ b.ciudad }}</h3>
            <div class="flex items-center gap-3 mt-1 text-sm text-gray-500">
              <span>Sistema: <strong>{{ b.sistema }}</strong></span>
              <span>·</span>
              <span>{{ b.total_prospectos }} prospectos</span>
              <span>·</span>
              <span>{{ formatFecha(b.creado_en) }}</span>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <span :class="estadoClase(b.estado)" class="px-3 py-1 rounded-full text-xs font-semibold">
            {{ b.estado }}
          </span>
          <router-link :to="`/busqueda/${b.id}`"
            class="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition">
            Ver prospectos →
          </router-link>
          <button @click="eliminar(b.id)"
            class="text-red-400 hover:text-red-600 px-2 py-2 rounded-lg hover:bg-red-50 transition text-sm">
            Eliminar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'

const busquedas = ref([])
const cargando = ref(true)

onMounted(async () => {
  const { data } = await axios.get('/api/busquedas')
  busquedas.value = data
  cargando.value = false
})

async function eliminar(id) {
  if (!confirm('¿Eliminar esta búsqueda y todos sus prospectos?')) return
  await axios.delete(`/api/busquedas/${id}`)
  busquedas.value = busquedas.value.filter(b => b.id !== id)
}

function formatFecha(f) {
  return new Date(f).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function estadoClase(estado) {
  const clases = {
    buscando: 'bg-yellow-100 text-yellow-700',
    completada: 'bg-green-100 text-green-700',
    error: 'bg-red-100 text-red-700',
  }
  return clases[estado] || 'bg-gray-100 text-gray-600'
}
</script>

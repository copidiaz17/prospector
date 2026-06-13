<template>
  <div class="min-h-screen bg-gray-50">
    <nav class="bg-blue-700 text-white shadow-lg">
      <div class="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <router-link to="/" class="flex items-center gap-2 font-bold text-xl">
          🎯 Prospector
          <span class="text-blue-200 text-sm font-normal">by IA</span>
        </router-link>
        <router-link to="/nueva-busqueda"
          class="bg-white text-blue-700 px-4 py-2 rounded-lg font-semibold text-sm hover:bg-blue-50 transition">
          + Nueva búsqueda
        </router-link>
      </div>
    </nav>
    <main class="max-w-7xl mx-auto px-4 py-8">
      <router-view />
    </main>
  </div>
</template>

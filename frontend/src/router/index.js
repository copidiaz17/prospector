import { createRouter, createWebHistory } from 'vue-router'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: () => import('../views/HomeView.vue') },
    { path: '/nueva-busqueda', component: () => import('../views/NuevaBusquedaView.vue') },
    { path: '/busqueda/:id', component: () => import('../views/ProspectosView.vue') },
  ]
})

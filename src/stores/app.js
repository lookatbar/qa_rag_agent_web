import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  const sidebarCollapsed = ref(false)
  const activeNav = ref('chat')

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function setActiveNav(nav) {
    activeNav.value = nav
  }

  return {
    sidebarCollapsed,
    activeNav,
    toggleSidebar,
    setActiveNav
  }
})

import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler } from './services/http'
import { useAuthStore } from './stores/auth'

const app = createApp(App)

app.use(createPinia())
app.use(router)

const auth = useAuthStore()

setUnauthorizedHandler(() => {
  auth.logout()
  router.push({ name: 'login' })
})

if (auth.isAuthenticated) auth.fetchMe()

app.mount('#app')

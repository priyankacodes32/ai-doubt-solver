import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'


// https://vite.dev/config/
const API_TARGET = 'http://localhost:5000'

export default defineConfig({
  // Set to true to show the Vite DevTools badge in the page during development
  devtools: false,
  plugins: [react()],
  server: {
    // The app calls /api and /uploads on its own origin; forward both to Express
    proxy: {
      '/api': API_TARGET,
      '/uploads': API_TARGET,
    },
  },
})

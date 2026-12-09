import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Относительные пути нужны, чтобы билд работал на GitLab Pages:
  // https://<логин>.gitlab.io/<имя-проекта>/
  base: './',
})

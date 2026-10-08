/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import svgr from "vite-plugin-svgr";

export default defineConfig({
  envDir: '../',
  plugins: [react(), tailwindcss(), svgr()],
  test: {
    globals:true,
    setupFiles:"./src/tests/setup.ts",
    environment: "jsdom",
    // Sólo los tests del frontend: evita que vitest levante archivos de otros
    // proyectos/artefactos locales (p. ej. worktrees) que aparezcan en frontend/.
    include: ["src/**/*.{test,spec}.{ts,tsx}"]
  },
  server: {
    host: '0.0.0.0',
    port: 5173
  }
})

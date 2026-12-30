import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const isElectron = process.env.VITE_ELECTRON?.trim() === '1'

export default defineConfig({
  // Electron loads via file:// so it needs relative paths (./)
  base: isElectron ? './' : '/',
  plugins: [react()],
})

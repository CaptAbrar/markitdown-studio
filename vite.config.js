import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

import { cloudflare } from "@cloudflare/vite-plugin";

const isElectron = process.env.VITE_ELECTRON?.trim() === '1'

export default defineConfig({
  // Electron loads via file:// so needs relative paths (./)
  // Cloudflare Workers need absolute paths (/)
  base: isElectron ? './' : '/',
  plugins: isElectron ? [react()] : [react(), cloudflare()],
})

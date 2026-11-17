import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

function findWindowsKitsBinDir() {
  const kitsBinRoot = 'C:\\Program Files (x86)\\Windows Kits\\10\\bin'
  if (!fs.existsSync(kitsBinRoot)) return null

  const versions = fs
    .readdirSync(kitsBinRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d+\.\d+\.\d+\.\d+$/.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .reverse()

  for (const version of versions) {
    const candidate = path.join(kitsBinRoot, version, 'x64')
    if (
      fs.existsSync(path.join(candidate, 'makeappx.exe')) &&
      fs.existsSync(path.join(candidate, 'makepri.exe'))
    ) {
      return candidate
    }
  }

  return null
}

function runCommand(command, args, env) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    env,
    shell: process.platform === 'win32',
  })
  if (result.status !== 0) {
    process.exit(result.status || 1)
  }
}

const buildEnv = {
  ...process.env,
  VITE_ELECTRON: '1',
}

if (!buildEnv.ELECTRON_BUILDER_WINDOWS_KITS_PATH) {
  const kitsDir = findWindowsKitsBinDir()
  if (kitsDir) {
    buildEnv.ELECTRON_BUILDER_WINDOWS_KITS_PATH = kitsDir
    console.log(`Using Windows SDK tools from: ${kitsDir}`)
  }
}

// Store submissions are signed by Microsoft during Partner Center ingestion.
delete buildEnv.CSC_LINK
delete buildEnv.CSC_KEY_PASSWORD
delete buildEnv.WIN_CSC_LINK
delete buildEnv.WIN_CSC_KEY_PASSWORD

console.log('1/2 Building Electron renderer bundle...')
runCommand('npx', ['vite', 'build'], buildEnv)

console.log('2/2 Packaging unsigned x64 MSIX for Microsoft Store upload...')
runCommand('npx', ['electron-builder', '--win', 'appx', '--x64'], buildEnv)

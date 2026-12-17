const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron')
const { spawn } = require('node:child_process')
const { existsSync, mkdirSync } = require('node:fs')
const path = require('node:path')
const isDev = !app.isPackaged
const PROTOCOL = 'markitdown'
let mainWindow
let pendingAuthUrl
function appIconPath() { return app.isPackaged ? path.join(__dirname, '..', 'dist', 'markitdown.png') : path.join(__dirname, '..', 'public', 'markitdown.png') }
function conversionRuntimeRoot() { return app.isPackaged ? process.resourcesPath : path.join(__dirname, '..', 'runtime') }
function userTessdataDir() {
  const baseDir = process.env.LOCALAPPDATA || app.getPath('userData')
  const dir = path.join(baseDir, 'MarkItDown', 'tessdata')
  try {
    mkdirSync(dir, { recursive: true })
  } catch {
    // Ignore directory creation failures if permissions prevent writing.
  }
  return dir
}
function conversionCommand() {
  const workerExe = path.join(conversionRuntimeRoot(), 'worker', 'markitdown_worker.exe')
  const devWorkerExe = path.join(__dirname, '..', 'runtime', 'worker', 'markitdown_worker', 'markitdown_worker.exe')
  if (process.platform === 'win32' && existsSync(workerExe)) return { command: workerExe, args: [] }
  if (process.platform === 'win32' && existsSync(devWorkerExe)) return { command: devWorkerExe, args: [] }
  const bundled = path.join(process.resourcesPath || '', 'python', 'markitdown_worker.py')
  if (app.isPackaged && existsSync(bundled)) return { command: process.platform === 'win32' ? 'python.exe' : 'python3', args: [bundled] }
  return { command: process.platform === 'win32' ? 'python' : 'python3', args: [path.join(__dirname, '..', 'python', 'markitdown_worker.py')] }
}
function conversionEnvironment(ocrLang, forceOcr = false) {
  const env = { ...process.env }
  env.PYTHONUTF8 = '1'
  env.PYTHONIOENCODING = 'utf-8'

  const runtimeRoot = conversionRuntimeRoot()
  const tesseractDir = path.join(runtimeRoot, 'tesseract')
  const tesseractExe = path.join(tesseractDir, 'tesseract.exe')
  const tessdataDir = path.join(tesseractDir, 'tessdata')
  const writableTessdataDir = userTessdataDir()
  const ffmpegBin = path.join(runtimeRoot, 'ffmpeg', 'bin')
  const pathParts = []

  if (existsSync(tesseractExe)) {
    env.TESSERACT_CMD = tesseractExe
    pathParts.push(tesseractDir)
  }
  env.MARKITDOWN_USER_TESSDATA_DIR = writableTessdataDir
  if (existsSync(tessdataDir)) {
    env.MARKITDOWN_BUNDLED_TESSDATA_DIR = tessdataDir
    env.TESSDATA_PREFIX = tessdataDir
  }
  if (typeof ocrLang === 'string' && /^[a-z]{3}(\+[a-z]{3})*$/i.test(ocrLang.trim())) {
    env.TESSERACT_LANG = ocrLang.trim().toLowerCase()
  }
  if (forceOcr === true) {
    env.MARKITDOWN_FORCE_OCR = '1'
  } else {
    delete env.MARKITDOWN_FORCE_OCR
  }
  if (existsSync(ffmpegBin)) pathParts.push(ffmpegBin)
  if (pathParts.length) env.PATH = [...pathParts, env.PATH || ''].join(path.delimiter)

  return env
}
function deliverAuthUrl(url) {
  if (!url || url.length > 16_384) return
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show()
    mainWindow.focus()
    mainWindow.webContents.send('auth-callback', url)
  } else pendingAuthUrl = url
}
function createWindow() { Menu.setApplicationMenu(null); mainWindow = new BrowserWindow({ width: 1280, height: 860, minWidth: 960, minHeight: 700, backgroundColor: '#F4F4F0', autoHideMenuBar: true, icon: appIconPath(), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } }); mainWindow.removeMenu(); mainWindow.setMenuBarVisibility(false); if (isDev) mainWindow.loadURL('http://127.0.0.1:5173'); else mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html')); mainWindow.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' } }); mainWindow.webContents.on('did-finish-load', () => { if (pendingAuthUrl) { deliverAuthUrl(pendingAuthUrl); pendingAuthUrl = undefined } }) }
function handleProtocol(url) {
  if (!url || !url.startsWith(`${PROTOCOL}://`)) return
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== `${PROTOCOL}:` || parsed.hostname !== 'auth' || parsed.pathname !== '/callback') return
    deliverAuthUrl(url)
  } catch {
    // Ignore malformed protocol input.
  }
}
if (!process.windowsStore) {
  if (process.defaultApp && process.argv[1]) app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [path.resolve(process.argv[1])]); else app.setAsDefaultProtocolClient(PROTOCOL)
}
if (!app.requestSingleInstanceLock()) app.quit(); else { app.on('second-instance', (_event, commandLine) => handleProtocol(commandLine.find((arg) => arg.startsWith(`${PROTOCOL}://`)))); app.whenReady().then(() => { createWindow(); handleProtocol(process.argv.find((arg) => arg.startsWith(`${PROTOCOL}://`))) }) }
app.on('open-url', (event, url) => { event.preventDefault(); handleProtocol(url) })
function openUrlInStandardBrowser(targetUrl) {
  if (process.platform === 'win32') {
    try {
      // Launching via explorer.exe delegates URL activation to the user's non-elevated Windows shell,
      // preventing an elevated Electron process from opening a separate elevated/protected browser profile.
      const child = spawn('explorer.exe', [targetUrl], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      })
      child.unref()
      return Promise.resolve()
    } catch {
      return shell.openExternal(targetUrl)
    }
  }
  return shell.openExternal(targetUrl)
}
ipcMain.handle('open-external', (_event, url) => {
  if (typeof url !== 'string') throw new Error('Invalid external URL')
  const parsed = new URL(url)
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'markitdown.neosparkx.com') throw new Error('External navigation is restricted to the MarkItDown login site')
  return openUrlInStandardBrowser(parsed.toString())
})
ipcMain.handle('open-tessdata-folder', async () => {
  const dir = userTessdataDir()
  const errorMessage = await shell.openPath(dir)
  if (errorMessage) throw new Error(errorMessage)
  return dir
})
ipcMain.handle('show-open-dialog', async () => { const result = await dialog.showOpenDialog(mainWindow, { properties: ['openFile', 'multiSelections'] }); return result.canceled ? [] : result.filePaths })
ipcMain.handle('convert-file', async (_event, filePath, options = {}) => {
  if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) throw new Error('Invalid file path')
  const ocrLang = typeof options?.ocrLang === 'string' ? options.ocrLang.trim().toLowerCase() : ''
  const forceOcr = Boolean(options?.forceOcr)
  const ext = path.extname(filePath).toLowerCase()
  const isOcrEligible = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tif', '.tiff', '.webp', '.pdf'].includes(ext)
  if (isOcrEligible && ocrLang && /^[a-z]{3}(\+[a-z]{3})*$/.test(ocrLang)) {
    const bundledTessdataDir = path.join(conversionRuntimeRoot(), 'tesseract', 'tessdata')
    const writableTessdataDir = userTessdataDir()
    if (existsSync(bundledTessdataDir) || existsSync(writableTessdataDir)) {
      const missing = ocrLang.split('+').filter((code) => (
        !existsSync(path.join(writableTessdataDir, `${code}.traineddata`)) &&
        !existsSync(path.join(bundledTessdataDir, `${code}.traineddata`))
      ))
      if (missing.length > 0) {
        throw new Error(
          `OCR language pack(s) not installed: ${missing.join(', ')}. Place ${missing.map((c) => `${c}.traineddata`).join(', ')} in "${writableTessdataDir}" or switch OCR language back to English (eng).`
        )
      }
    }
  }
  const worker = conversionCommand()
  return new Promise((resolve, reject) => {
    const child = spawn(worker.command, [...worker.args, filePath], { windowsHide: true, env: conversionEnvironment(ocrLang, forceOcr) })
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk) => { stdout += chunk })
    child.stderr.on('data', (chunk) => { stderr += chunk })
    child.on('error', (error) => reject(new Error(`Could not start the bundled MarkItDown engine. ${error.message}`)))
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(stderr.trim() || `MarkItDown exited with code ${code}`))
      try {
        resolve(JSON.parse(stdout))
      } catch {
        reject(new Error('MarkItDown returned invalid output'))
      }
    })
  })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })

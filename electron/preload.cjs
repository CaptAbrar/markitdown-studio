const { contextBridge, ipcRenderer, webUtils } = require('electron')

const authListeners = new Set()
const authQueue = []

ipcRenderer.on('auth-callback', (_event, url) => {
  if (authListeners.size === 0) authQueue.push(url)
  else authListeners.forEach((listener) => listener(url))
})

contextBridge.exposeInMainWorld('markitdown', {
  isElectron: true,
  getPathForFile: (file) => webUtils.getPathForFile(file),
  convertFile: (file, options) => ipcRenderer.invoke('convert-file', webUtils.getPathForFile(file), options || {}),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  showOpenDialog: () => ipcRenderer.invoke('show-open-dialog'),
  onAuthCallback: (callback) => {
    authListeners.add(callback)
    while (authQueue.length > 0) callback(authQueue.shift())
    return () => authListeners.delete(callback)
  },
})

import { ipcRenderer, contextBridge } from 'electron'

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('api', {
  onSyncLog: (listener: (line: string) => void) => {
    const handler = (_e: any, line: string) => listener(line)
    ipcRenderer.on('sync:log', handler)
    return () => ipcRenderer.off('sync:log', handler as any)
  },
  saveNotion: (creds: { token: string; databaseId: string }) => ipcRenderer.invoke('creds:saveNotion', creds),
  loadNotion: () => ipcRenderer.invoke('creds:loadNotion') as Promise<{ token: string; databaseId: string } | null>,
  saveTelegram: (creds: { apiId: string; apiHash: string; sessionString: string }) => ipcRenderer.invoke('creds:saveTelegram', creds),
  loadTelegram: () => ipcRenderer.invoke('creds:loadTelegram') as Promise<{ apiId: string; apiHash: string; sessionString: string } | null>,
  startSync: (chatSubstr: string) => ipcRenderer.invoke('sync:start', chatSubstr) as Promise<boolean>,
  stopSync: () => ipcRenderer.invoke('sync:stop') as Promise<boolean>,

  // Telegram login funnel
  validateTelegramSession: () => ipcRenderer.invoke('tg:validate') as Promise<{ valid: boolean; message?: string; reason?: string }>,
  startTelegramLogin: () => ipcRenderer.invoke('tg:login:start') as Promise<boolean>,
  answerTelegramLogin: (value: string) => ipcRenderer.invoke('tg:login:answer', value) as Promise<boolean>,
  onTgPrompt: (listener: (payload: { field: 'phone' | 'code' | 'password' }) => void) => {
    const handler = (_e: any, payload: any) => listener(payload)
    ipcRenderer.on('tg:prompt', handler)
    return () => ipcRenderer.off('tg:prompt', handler as any)
  },
  onTgSession: (listener: (session: string) => void) => {
    const handler = (_e: any, session: string) => listener(session)
    ipcRenderer.on('tg:session', handler)
    return () => ipcRenderer.off('tg:session', handler as any)
  },

  // Development mode toggle
  setDevMode: (devMode: boolean) => ipcRenderer.invoke('dev:setMode', devMode) as Promise<boolean>,
  debugCredentials: () => ipcRenderer.invoke('dev:debugCredentials') as Promise<any>,
})

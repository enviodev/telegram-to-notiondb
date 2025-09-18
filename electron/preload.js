import { ipcRenderer, contextBridge } from 'electron';
// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('api', {
    onSyncLog: (listener) => {
        const handler = (_e, line) => listener(line);
        ipcRenderer.on('sync:log', handler);
        return () => ipcRenderer.off('sync:log', handler);
    },
    saveNotion: (creds) => ipcRenderer.invoke('creds:saveNotion', creds),
    loadNotion: () => ipcRenderer.invoke('creds:loadNotion'),
    saveTelegram: (creds) => ipcRenderer.invoke('creds:saveTelegram', creds),
    loadTelegram: () => ipcRenderer.invoke('creds:loadTelegram'),
    startSync: (chatSubstr) => ipcRenderer.invoke('sync:start', chatSubstr),
    stopSync: () => ipcRenderer.invoke('sync:stop'),
    // Telegram login funnel
    validateTelegramSession: () => ipcRenderer.invoke('tg:validate'),
    startTelegramLogin: () => ipcRenderer.invoke('tg:login:start'),
    answerTelegramLogin: (value) => ipcRenderer.invoke('tg:login:answer', value),
    onTgPrompt: (listener) => {
        const handler = (_e, payload) => listener(payload);
        ipcRenderer.on('tg:prompt', handler);
        return () => ipcRenderer.off('tg:prompt', handler);
    },
    onTgSession: (listener) => {
        const handler = (_e, session) => listener(session);
        ipcRenderer.on('tg:session', handler);
        return () => ipcRenderer.off('tg:session', handler);
    },
    // Development mode toggle
    setDevMode: (devMode) => ipcRenderer.invoke('dev:setMode', devMode),
    debugCredentials: () => ipcRenderer.invoke('dev:debugCredentials'),
});

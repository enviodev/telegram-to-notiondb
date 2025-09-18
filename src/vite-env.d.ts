/// <reference types="vite/client" />

interface Window {
    api: {
        onSyncLog: (listener: (line: string) => void) => () => void
        saveNotion: (creds: { token: string; databaseId: string }) => Promise<any>
        loadNotion: () => Promise<{ token: string; databaseId: string } | null>
        saveTelegram: (creds: { apiId: string; apiHash: string; sessionString: string }) => Promise<any>
        loadTelegram: () => Promise<{ apiId: string; apiHash: string; sessionString: string } | null>
        startSync: (chatSubstr: string) => Promise<boolean>
        stopSync: () => Promise<boolean>
        validateTelegramSession: () => Promise<{ valid: boolean; message?: string; reason?: string }>
        startTelegramLogin: () => Promise<boolean>
        answerTelegramLogin: (value: string) => Promise<boolean>
        onTgPrompt: (listener: (payload: { field: 'phone' | 'code' | 'password' }) => void) => () => void
        onTgSession: (listener: (session: string) => void) => () => void
        setDevMode: (devMode: boolean) => Promise<boolean>
        debugCredentials: () => Promise<any>
    }
}
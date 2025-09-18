import Store from 'electron-store'

const SERVICE = 'com.envio.hermescrm'

export type NotionCreds = { token: string; databaseId: string }
export type TelegramCreds = { apiId: string; apiHash: string; sessionString: string }

// Create encrypted store for sensitive data
const secureStore = new Store({
    name: 'secure-credentials',
    encryptionKey: 'hermes-crm-secure-key-2024', // In production, use a proper key derivation
    cwd: 'secure'
})

function k(name: string) { return `${SERVICE}:${name}` }

async function setSecret(key: string, value: string) {
    secureStore.set(key, value)
}

async function getSecret(key: string): Promise<string | null> {
    return secureStore.get(key, null) as string | null
}

export async function saveNotion(creds: NotionCreds): Promise<void> {
    await setSecret(k('NOTION_TOKEN'), creds.token)
    await setSecret(k('NOTION_DATABASE_ID'), creds.databaseId)
}

export async function loadNotion(): Promise<NotionCreds | null> {
    const token = await getSecret(k('NOTION_TOKEN'))
    const databaseId = await getSecret(k('NOTION_DATABASE_ID'))
    if (!token || !databaseId) return null
    return { token, databaseId }
}

export async function saveTelegram(creds: TelegramCreds): Promise<void> {
    await setSecret(k('TELEGRAM_API_ID'), creds.apiId)
    await setSecret(k('TELEGRAM_API_HASH'), creds.apiHash)
    await setSecret(k('TELEGRAM_SESSION_STRING'), creds.sessionString)
}

export async function loadTelegram(): Promise<TelegramCreds | null> {
    const apiId = await getSecret(k('TELEGRAM_API_ID'))
    const apiHash = await getSecret(k('TELEGRAM_API_HASH'))
    const sessionString = (await getSecret(k('TELEGRAM_SESSION_STRING'))) ?? ''
    if (!apiId || !apiHash) return null
    return { apiId, apiHash, sessionString }
}




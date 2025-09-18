import Store from 'electron-store';
const SERVICE = 'com.envio.hermescrm';
// Create encrypted store for sensitive data
const secureStore = new Store({
    name: 'secure-credentials',
    encryptionKey: 'hermes-crm-secure-key-2024', // In production, use a proper key derivation
    cwd: 'secure'
});
function k(name) { return `${SERVICE}:${name}`; }
async function setSecret(key, value) {
    secureStore.set(key, value);
}
async function getSecret(key) {
    return secureStore.get(key, null);
}
export async function saveNotion(creds) {
    await setSecret(k('NOTION_TOKEN'), creds.token);
    await setSecret(k('NOTION_DATABASE_ID'), creds.databaseId);
}
export async function loadNotion() {
    const token = await getSecret(k('NOTION_TOKEN'));
    const databaseId = await getSecret(k('NOTION_DATABASE_ID'));
    if (!token || !databaseId)
        return null;
    return { token, databaseId };
}
export async function saveTelegram(creds) {
    await setSecret(k('TELEGRAM_API_ID'), creds.apiId);
    await setSecret(k('TELEGRAM_API_HASH'), creds.apiHash);
    await setSecret(k('TELEGRAM_SESSION_STRING'), creds.sessionString);
}
export async function loadTelegram() {
    const apiId = await getSecret(k('TELEGRAM_API_ID'));
    const apiHash = await getSecret(k('TELEGRAM_API_HASH'));
    const sessionString = (await getSecret(k('TELEGRAM_SESSION_STRING'))) ?? '';
    if (!apiId || !apiHash)
        return null;
    return { apiId, apiHash, sessionString };
}

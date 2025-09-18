import keytar from 'keytar';
import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
const SERVICE = 'com.envio.hermescrm';
function k(name) { return `${SERVICE}:${name}`; }
function secretsPath() {
    const dir = app.getPath('userData');
    return path.join(dir, 'secrets.json');
}
function readFileStore() {
    try {
        const p = secretsPath();
        if (!fs.existsSync(p))
            return {};
        const raw = fs.readFileSync(p, 'utf8');
        return JSON.parse(raw) || {};
    }
    catch {
        return {};
    }
}
function writeFileStore(data) {
    try {
        const p = secretsPath();
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, JSON.stringify(data, null, 2), { mode: 0o600 });
    }
    catch { }
}
async function setSecret(key, value) {
    try {
        await keytar.setPassword(SERVICE, key, value);
        return;
    }
    catch {
        const store = readFileStore();
        store[key] = value;
        writeFileStore(store);
    }
}
async function getSecret(key) {
    try {
        const v = await keytar.getPassword(SERVICE, key);
        if (v)
            return v;
    }
    catch { }
    const store = readFileStore();
    return store[key] ?? null;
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

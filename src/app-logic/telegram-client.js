import * as readline from 'readline';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { readTelegramCredentials } from './credentials';
const DEV_MODE = process.env.DEV_MODE !== 'false';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
function getApiCredentials() {
    const provided = readTelegramCredentials();
    if (!provided)
        throw new Error('Telegram credentials not provided');
    return { apiId: parseInt(provided.apiId), apiHash: provided.apiHash };
}
function getSessionString() {
    const provided = readTelegramCredentials();
    return provided?.sessionString || null;
}
async function startWithAuthentication() {
    await client.start({
        phoneNumber: async () => {
            const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
            return new Promise((resolve) => { rl.question('Please enter your phone number (including country code): ', (phone) => { rl.close(); resolve(phone); }); });
        },
        password: async () => {
            const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
            return new Promise((resolve) => { rl.question('Please enter your 2FA password (if enabled): ', (password) => { rl.close(); resolve(password); }); });
        },
        phoneCode: async () => {
            const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
            return new Promise((resolve) => { rl.question('Please enter the code you received: ', (code) => { rl.close(); resolve(code); }); });
        },
        onError: (err) => console.log(err),
    });
}
let TelegramClientRef = null;
let StringSessionRef = null;
let client = null;
async function ensureTelegramModules() {
    if (TelegramClientRef && StringSessionRef)
        return;
    // Use CJS resolution to avoid ESM directory import issues
    const req = createRequire(import.meta.url);
    const tg = req('telegram');
    const sessions = req('telegram/sessions');
    TelegramClientRef = tg.TelegramClient;
    StringSessionRef = sessions.StringSession;
}
export async function loginToTelegram() {
    if (DEV_MODE)
        return;
    try {
        await ensureTelegramModules();
        const { apiId, apiHash } = getApiCredentials();
        const sessionString = getSessionString();
        console.log(sessionString ? '[Telegram] Using existing session...' : '[Telegram] No session found; starting login...');
        client = new TelegramClientRef(new StringSessionRef(sessionString || ''), apiId, apiHash, { connectionRetries: 5 });
        if (sessionString) {
            try {
                await client.connect();
                console.log('[Telegram] Connected with existing session');
            }
            catch {
                console.log('[Telegram] Session expired, starting login');
                await startWithAuthentication();
            }
        }
        else {
            await startWithAuthentication();
        }
        console.log('[Telegram] Connected');
        if (client.session) {
            const newSessionString = client.session.save();
            if (typeof newSessionString === 'string')
                console.log('[Telegram] Session string updated');
        }
    }
    catch (error) {
        console.error('[Telegram] Error during login:', error);
        throw error;
    }
}
export async function disconnect() {
    if (client) {
        await client.disconnect();
        client = null;
    }
}
export async function filterChatsByPattern(pattern) {
    if (DEV_MODE) {
        const filePath = path.resolve(__dirname, 'mock', 'telegram-chats.json');
        const json = fs.readFileSync(filePath, 'utf8');
        const all = JSON.parse(json);
        const sanitizedPattern = pattern.toLowerCase().trim();
        return all.filter((c) => String(c.title || '').toLowerCase().includes(sanitizedPattern));
    }
    await loginToTelegram();
    if (!client)
        throw new Error('Not connected to Telegram. Please login first.');
    try {
        console.log(`[Telegram] Filtering chats by pattern: "${pattern}"`);
        const dialogs = await client.getDialogs();
        const sanitizedPattern = pattern.toLowerCase().trim();
        const matchingChats = dialogs.filter((dialog) => {
            const entity = dialog.entity;
            if (!entity)
                return false;
            let title = '';
            if ('title' in entity)
                title = entity.title || '';
            else if ('firstName' in entity)
                title = (entity.firstName || '') + ' ' + (entity.lastName || '');
            else if ('username' in entity)
                title = entity.username || '';
            return title.toLowerCase().includes(sanitizedPattern);
        });
        if (matchingChats.length === 0) {
            console.log(`[Telegram] No chats found matching pattern: "${pattern}"`);
            return [];
        }
        console.log(`[Telegram] Found ${matchingChats.length} chats matching "${pattern}"`);
        const chatData = matchingChats.map((dialog) => {
            const entity = dialog.entity;
            if (!entity)
                return null;
            let title = '';
            let username = '';
            let id = entity.id;
            let type = entity.className || 'Unknown';
            if ('title' in entity)
                title = entity.title || 'Unknown Title';
            else if ('firstName' in entity) {
                title = (entity.firstName || '') + ' ' + (entity.lastName || '').trim();
                username = entity.username || '';
            }
            else if ('username' in entity) {
                title = entity.username || 'Unknown Username';
                username = entity.username || '';
            }
            return { title, username, id, type };
        }).filter((chat) => chat !== null);
        return chatData;
    }
    catch (error) {
        console.error('[Telegram] Error filtering chats:', error);
        throw error;
    }
}

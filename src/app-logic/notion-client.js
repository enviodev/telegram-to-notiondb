import { Client } from '@notionhq/client';
import { filterChatsByPattern, disconnect } from './telegram-client';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { readNotionCredentials } from './credentials';
const DEV_MODE = process.env.DEV_MODE !== 'false';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
function getNotionCredentials() {
    if (DEV_MODE)
        return { token: 'dev-token', databaseId: 'dev-db' };
    const provided = readNotionCredentials();
    if (!provided)
        throw new Error('Notion credentials not provided');
    return provided;
}
let notionClient = null;
export function initializeNotionClient() {
    if (notionClient)
        return notionClient;
    const { token } = getNotionCredentials();
    notionClient = new Client({ auth: token });
    return notionClient;
}
export async function getAllPages() {
    try {
        const t0 = Date.now();
        if (DEV_MODE) {
            const filePath = path.resolve(__dirname, 'mock', 'notion-pages.json');
            const json = fs.readFileSync(filePath, 'utf8');
            const data = JSON.parse(json);
            const names = Array.isArray(data) ? data : [];
            console.log(`[Notion][DEV] Loaded ${names.length} mock pages in ${Date.now() - t0}ms`);
            return names;
        }
        console.log('[Notion] Initializing client...');
        const client = initializeNotionClient();
        const { databaseId } = getNotionCredentials();
        const names = [];
        let hasMore = true;
        let startCursor = undefined;
        let pageCount = 0;
        while (hasMore) {
            pageCount++;
            console.log(`[Notion] Querying database page ${pageCount}...`);
            const response = await client.databases.query({ database_id: databaseId, start_cursor: startCursor, page_size: 100 });
            response.results.forEach((page) => {
                if (page.properties && page.properties.Name) {
                    const nameProperty = page.properties.Name;
                    if (nameProperty.type === 'title' && nameProperty.title) {
                        const name = nameProperty.title.map((t) => t.plain_text).join('').trim();
                        if (name)
                            names.push(name);
                    }
                }
            });
            hasMore = response.has_more;
            startCursor = response.next_cursor || undefined;
        }
        console.log(`[Notion] Retrieved ${names.length} pages in ${Date.now() - t0}ms`);
        return names;
    }
    catch (error) {
        console.error('[Notion] Error fetching page names:', error);
        throw error;
    }
}
export async function findNewChats(chat_substr) {
    try {
        console.log(`[Sync] Finding new chats for substring: "${chat_substr}"`);
        const notionNames = await getAllPages();
        console.log(`[Sync] Loaded Notion names: ${notionNames.length}`);
        const telegramChats = await filterChatsByPattern(chat_substr);
        console.log(`[Sync] Loaded Telegram chats: ${telegramChats.length}`);
        const newChats = [];
        const existingChats = [];
        console.log(`[Telegram] Candidates (${telegramChats.length}):`);
        telegramChats.forEach(c => console.log(` - ${c.title}`));
        telegramChats.forEach(chat => {
            const chatName = chat.title.toLowerCase().trim();
            const existsInNotion = notionNames.some(n => n.toLowerCase().trim() === chatName);
            if (existsInNotion)
                existingChats.push(chat);
            else
                newChats.push(chat);
        });
        console.log(`[Notion] Existing (${existingChats.length}):`);
        existingChats.forEach(c => console.log(` = ${c.title}`));
        console.log(`[Sync] New to add (${newChats.length}):`);
        newChats.forEach(c => console.log(` + ${c.title}`));
        return newChats;
    }
    catch (error) {
        console.error('[Sync] Error finding new chats:', error);
        throw error;
    }
}
export async function addChatsToNotion(chats) {
    try {
        if (chats.length === 0)
            return;
        if (DEV_MODE) {
            chats.forEach(c => console.log(`[Notion][DEV] Would add: ${c.title}`));
            return;
        }
        const client = initializeNotionClient();
        const { databaseId } = getNotionCredentials();
        for (const chat of chats) {
            try {
                console.log(`[Notion] Creating page for: ${chat.title}`);
                const properties = {
                    Name: { title: [{ text: { content: chat.title } }] },
                };
                const t0 = Date.now();
                await client.pages.create({ parent: { database_id: databaseId }, properties });
                console.log(`[Notion] Created: ${chat.title} in ${Date.now() - t0}ms`);
                await new Promise(r => setTimeout(r, 100));
            }
            catch (error) {
                console.error(`[Notion] Failed to add ${chat.title}:`, error);
            }
        }
    }
    catch (error) {
        console.error('[Notion] Error adding chats:', error);
        throw error;
    }
}
export async function addNewChatsToNotion(chat_substr) {
    try {
        console.log('[Sync] Starting end-to-end sync...');
        const newChats = await findNewChats(chat_substr);
        if (newChats.length === 0)
            return;
        await addChatsToNotion(newChats);
        console.log('[Sync] Add step finished');
    }
    catch (error) {
        console.error('[Sync] Error in addNewChatsToNotion:', error);
        throw error;
    }
    finally {
        console.log('[Sync] Disconnecting from Telegram...');
        await disconnect();
        console.log('[Sync] Disconnect complete');
    }
}

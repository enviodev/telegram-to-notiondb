import { Client } from '@notionhq/client'
// Removed direct import to avoid ESM issues - will use spawn for telegram operations
import * as fs from 'fs'
import * as path from 'path'
import { fileURLToPath } from 'url'
const DEV_MODE = process.env.DEV_MODE !== 'false'
const __dirname = path.dirname(fileURLToPath(import.meta.url))

function getNotionCredentials() {
    if (DEV_MODE) return { token: 'dev-token', databaseId: 'dev-db' }
    const token = process.env.NOTION_TOKEN
    const databaseId = process.env.NOTION_DATABASE_ID
    if (!token || !databaseId) throw new Error('Notion credentials not provided')
    return { token, databaseId }
}

let notionClient: Client | null = null

export function initializeNotionClient(): Client {
    if (notionClient) return notionClient
    const { token } = getNotionCredentials()
    notionClient = new Client({ auth: token })
    return notionClient
}

export async function getAllPages(): Promise<string[]> {
    try {
        const t0 = Date.now()
        if (DEV_MODE) {
            const filePath = path.resolve(__dirname, 'mock', 'notion-pages.json')
            const json = fs.readFileSync(filePath, 'utf8')
            const data = JSON.parse(json)
            const names = Array.isArray(data) ? data : []
            console.log(`[Notion][DEV] Loaded ${names.length} mock pages in ${Date.now() - t0}ms`)
            return names
        }
        console.log('[Notion] Initializing client...')
        const client = initializeNotionClient()
        const { databaseId } = getNotionCredentials()

        const names: string[] = []
        let hasMore = true
        let startCursor: string | undefined = undefined
        let pageCount = 0

        while (hasMore) {
            pageCount++
            console.log(`[Notion] Querying database page ${pageCount}...`)
            const response: any = await client.databases.query({ database_id: databaseId, start_cursor: startCursor, page_size: 100 })
            response.results.forEach((page: any) => {
                if (page.properties && page.properties.Name) {
                    const nameProperty = page.properties.Name
                    if (nameProperty.type === 'title' && nameProperty.title) {
                        const name = nameProperty.title.map((t: any) => t.plain_text).join('').trim()
                        if (name) names.push(name)
                    }
                }
            })
            hasMore = response.has_more
            startCursor = response.next_cursor || undefined
        }
        console.log(`[Notion] Retrieved ${names.length} pages in ${Date.now() - t0}ms`)
        return names
    } catch (error) {
        console.error('[Notion] Error fetching page names:', error)
        throw error
    }
}

async function filterChatsByPattern(pattern: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
        const { spawn } = require('child_process');
        const nodeBin = process.platform === 'win32' ? 'node.exe' : 'node';
        const filterScript = path.resolve(__dirname, '..', '..', 'scripts', 'filter-chats.cjs');

        console.log(`[Telegram] Filtering chats using script: ${filterScript}`);

        const child = spawn(nodeBin, [filterScript, pattern], {
            env: {
                ...process.env,
                TELEGRAM_API_ID: process.env.TELEGRAM_API_ID,
                TELEGRAM_API_HASH: process.env.TELEGRAM_API_HASH,
                TELEGRAM_SESSION_STRING: process.env.TELEGRAM_SESSION_STRING,
                DEV_MODE: process.env.DEV_MODE
            },
            stdio: ['ignore', 'pipe', 'pipe']
        });

        let output = '';
        let errorOutput = '';

        child.stdout.on('data', (data: any) => {
            output += data.toString();
        });

        child.stderr.on('data', (data: any) => {
            const text = data.toString();
            errorOutput += text;
            console.log(text.trim()); // Log stderr to console for debugging
        });

        child.on('close', (code: any) => {
            if (code === 0) {
                try {
                    const result = JSON.parse(output.trim());
                    resolve(result);
                } catch (e: any) {
                    reject(new Error(`Failed to parse filter result: ${e.message}`));
                }
            } else {
                reject(new Error(`Filter script failed with code ${code}: ${errorOutput}`));
            }
        });

        child.on('error', (error: any) => {
            reject(new Error(`Failed to run filter script: ${error.message}`));
        });
    });
}

export async function findNewChats(chat_substr: string): Promise<any[]> {
    try {
        console.log(`[Sync] Finding new chats for substring: "${chat_substr}"`)
        const notionNames = await getAllPages()
        console.log(`[Sync] Loaded Notion names: ${notionNames.length}`)
        const telegramChats = await filterChatsByPattern(chat_substr)
        console.log(`[Sync] Loaded Telegram chats: ${telegramChats.length}`)
        const newChats: any[] = []
        const existingChats: any[] = []

        console.log(`[Telegram] Candidates (${telegramChats.length}):`)
        telegramChats.forEach(c => console.log(` - ${c.title}`))

        telegramChats.forEach(chat => {
            const chatName = chat.title.toLowerCase().trim()
            const existsInNotion = notionNames.some(n => n.toLowerCase().trim() === chatName)
            if (existsInNotion) existingChats.push(chat)
            else newChats.push(chat)
        })

        console.log(`[Notion] Existing (${existingChats.length}):`)
        existingChats.forEach(c => console.log(` = ${c.title}`))

        console.log(`[Sync] New to add (${newChats.length}):`)
        newChats.forEach(c => console.log(` + ${c.title}`))

        return newChats
    } catch (error) {
        console.error('[Sync] Error finding new chats:', error)
        throw error
    }
}

export async function addChatsToNotion(chats: any[]): Promise<void> {
    try {
        if (chats.length === 0) return
        if (DEV_MODE) {
            chats.forEach(c => console.log(`[Notion][DEV] Would add: ${c.title}`))
            return
        }

        const client = initializeNotionClient()
        const { databaseId } = getNotionCredentials()
        for (const chat of chats) {
            try {
                console.log(`[Notion] Creating page for: ${chat.title}`)
                const properties: any = {
                    Name: { title: [{ text: { content: chat.title } }] },
                }
                const t0 = Date.now()
                await client.pages.create({ parent: { database_id: databaseId }, properties })
                console.log(`[Notion] Created: ${chat.title} in ${Date.now() - t0}ms`)
                await new Promise(r => setTimeout(r, 100))
            } catch (error) {
                console.error(`[Notion] Failed to add ${chat.title}:`, error)
            }
        }
    } catch (error) {
        console.error('[Notion] Error adding chats:', error)
        throw error
    }
}

export async function addNewChatsToNotion(chat_substr: string): Promise<void> {
    try {
        console.log('[Sync] Starting end-to-end sync...')
        const newChats = await findNewChats(chat_substr)
        if (newChats.length === 0) {
            console.log('[Sync] No new chats to add')
            return
        }
        await addChatsToNotion(newChats)
        console.log('[Sync] Add step finished')
    } catch (error) {
        console.error('[Sync] Error in addNewChatsToNotion:', error)
        throw error
    }
}

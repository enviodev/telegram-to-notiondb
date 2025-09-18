/**
 * Main sync entry point - handles the full sync process
 */
import { addNewChatsToNotion } from './notion-client.js'

export async function runSync(chatSubstr: string): Promise<void> {
    console.log(`[Sync] Starting sync for pattern: "${chatSubstr}"`)
    await addNewChatsToNotion(chatSubstr)
    console.log('[Sync] Sync completed successfully')
}

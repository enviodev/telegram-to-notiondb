export type NotionCreds = { token: string; databaseId: string }
export type TelegramCreds = { apiId: string; apiHash: string; sessionString: string }

let notionCredsStore: NotionCreds | null = null
let telegramCredsStore: TelegramCreds | null = null

export function provideNotionCredentials(creds: NotionCreds) {
    notionCredsStore = creds
}

export function readNotionCredentials(): NotionCreds | null {
    return notionCredsStore
}

export function provideTelegramCredentials(creds: TelegramCreds) {
    telegramCredsStore = creds
}

export function readTelegramCredentials(): TelegramCreds | null {
    return telegramCredsStore
}

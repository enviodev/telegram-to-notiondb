let notionCredsStore = null;
let telegramCredsStore = null;
export function provideNotionCredentials(creds) {
    notionCredsStore = creds;
}
export function readNotionCredentials() {
    return notionCredsStore;
}
export function provideTelegramCredentials(creds) {
    telegramCredsStore = creds;
}
export function readTelegramCredentials() {
    return telegramCredsStore;
}

/**
 * Standalone CommonJS script to filter Telegram chats by pattern
 * This avoids ESM import issues with the telegram library
 */

const fs = require("node:fs");
const path = require("node:path");

const DEV_MODE = process.env.DEV_MODE !== "false";

async function filterChatsByPattern(pattern) {
  if (DEV_MODE) {
    // Mock data for development
    const mockPath = path.join(
      __dirname,
      "..",
      "src",
      "app-logic",
      "mock",
      "telegram-chats.json"
    );
    const json = fs.readFileSync(mockPath, "utf8");
    const all = JSON.parse(json);
    const sanitizedPattern = pattern.toLowerCase().trim();
    const filtered = all.filter((c) =>
      String(c.title || "")
        .toLowerCase()
        .includes(sanitizedPattern)
    );
    console.log(JSON.stringify(filtered));
    return;
  }

  // Production: Use actual Telegram API
  let TelegramClient, StringSession;

  try {
    // Try multiple ways to import Telegram modules
    try {
      const tg = require("telegram");
      TelegramClient = tg.TelegramClient;
      const sessions = require("telegram/sessions");
      StringSession = sessions.StringSession;
    } catch (e) {
      try {
        const sessions = require("telegram/sessions/StringSession");
        StringSession = sessions.StringSession || sessions.default || sessions;
        const tg = require("telegram");
        TelegramClient = tg.TelegramClient;
      } catch (e2) {
        try {
          const sessionsIndex = require("telegram/sessions/index.js");
          StringSession = sessionsIndex.StringSession;
          const tg = require("telegram");
          TelegramClient = tg.TelegramClient;
        } catch (e3) {
          const tg = require("telegram");
          TelegramClient = tg.TelegramClient;
          StringSession = tg.sessions?.StringSession;
        }
      }
    }

    if (!TelegramClient || !StringSession) {
      throw new Error("Could not import TelegramClient or StringSession");
    }

    const apiId = parseInt(process.env.TELEGRAM_API_ID);
    const apiHash = process.env.TELEGRAM_API_HASH;
    const sessionString = process.env.TELEGRAM_SESSION_STRING || "";

    if (!apiId || !apiHash) {
      throw new Error("Telegram API credentials not provided");
    }

    const client = new TelegramClient(
      new StringSession(sessionString),
      apiId,
      apiHash,
      { connectionRetries: 5 }
    );

    await client.connect();
    console.error(
      `[Telegram] Connected, filtering chats by pattern: "${pattern}"`
    );

    const dialogs = await client.getDialogs();
    const sanitizedPattern = pattern.toLowerCase().trim();

    const matchingChats = dialogs.filter((dialog) => {
      const entity = dialog.entity;
      if (!entity) return false;

      let title = "";
      if ("title" in entity) title = entity.title || "";
      else if ("firstName" in entity)
        title = (entity.firstName || "") + " " + (entity.lastName || "");
      else if ("username" in entity) title = entity.username || "";

      return title.toLowerCase().includes(sanitizedPattern);
    });

    console.error(
      `[Telegram] Found ${matchingChats.length} chats matching "${pattern}"`
    );

    const chatData = matchingChats
      .map((dialog) => {
        const entity = dialog.entity;
        if (!entity) return null;

        let title = "";
        let username = "";
        let id = entity.id;
        let type = entity.className || "Unknown";

        if ("title" in entity) title = entity.title || "Unknown Title";
        else if ("firstName" in entity) {
          title =
            (entity.firstName || "") + " " + (entity.lastName || "").trim();
          username = entity.username || "";
        } else if ("username" in entity) {
          title = entity.username || "Unknown Username";
          username = entity.username || "";
        }

        return { title, username, id, type };
      })
      .filter((chat) => chat !== null);

    await client.disconnect();

    // Output the result as JSON to stdout
    console.log(JSON.stringify(chatData));
  } catch (error) {
    console.error("[Telegram] Error filtering chats:", error.message);
    process.exit(1);
  }
}

// Get pattern from command line argument
const pattern = process.argv[2];
if (!pattern) {
  console.error("Usage: node filter-chats.cjs <pattern>");
  process.exit(1);
}

filterChatsByPattern(pattern).catch((error) => {
  console.error("Script error:", error);
  process.exit(1);
});

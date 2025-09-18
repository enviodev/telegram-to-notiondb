/**
 * Complete sync script in CommonJS to avoid all ESM issues
 * This script handles both Telegram filtering and Notion operations
 */

const fs = require("node:fs");
const path = require("node:path");

const DEV_MODE = process.env.DEV_MODE !== "false";

// Get sync parameters
const chatSubstr = process.argv[2];
if (!chatSubstr) {
  console.error("Usage: node sync-chats.cjs <chat_pattern>");
  process.exit(1);
}

console.log(`[Sync] Starting sync for pattern: "${chatSubstr}"`);

async function filterTelegramChats(pattern) {
  if (DEV_MODE) {
    console.log("[Telegram][DEV] Using mock data...");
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
    console.log(
      `[Telegram][DEV] Found ${filtered.length} mock chats matching "${pattern}"`
    );
    return filtered;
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
    console.log(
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

    console.log(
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
    return chatData;
  } catch (error) {
    console.error("[Telegram] Error filtering chats:", error.message);
    throw error;
  }
}

async function getNotionPages() {
  if (DEV_MODE) {
    console.log("[Notion][DEV] Using mock data...");
    const mockPath = path.join(
      __dirname,
      "..",
      "src",
      "app-logic",
      "mock",
      "notion-pages.json"
    );
    const json = fs.readFileSync(mockPath, "utf8");
    const data = JSON.parse(json);
    const names = Array.isArray(data) ? data : [];
    console.log(`[Notion][DEV] Loaded ${names.length} mock pages`);
    return names;
  }

  // Production: Use actual Notion API
  const { Client } = require("@notionhq/client");

  const token = process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_DATABASE_ID;

  if (!token || !databaseId) {
    throw new Error("Notion credentials not provided");
  }

  console.log("[Notion] Initializing client...");
  const client = new Client({ auth: token });

  const names = [];
  let hasMore = true;
  let startCursor = undefined;
  let pageCount = 0;

  while (hasMore) {
    pageCount++;
    console.log(`[Notion] Querying database page ${pageCount}...`);
    const response = await client.databases.query({
      database_id: databaseId,
      start_cursor: startCursor,
      page_size: 100,
    });

    response.results.forEach((page) => {
      if (page.properties && page.properties.Name) {
        const nameProperty = page.properties.Name;
        if (nameProperty.type === "title" && nameProperty.title) {
          const name = nameProperty.title
            .map((t) => t.plain_text)
            .join("")
            .trim();
          if (name) names.push(name);
        }
      }
    });

    hasMore = response.has_more;
    startCursor = response.next_cursor || undefined;
  }

  console.log(`[Notion] Retrieved ${names.length} pages`);
  return names;
}

async function addChatsToNotion(chats) {
  if (chats.length === 0) {
    console.log("[Sync] No chats to add");
    return;
  }

  if (DEV_MODE) {
    console.log("[Notion][DEV] Would add the following chats:");
    chats.forEach((c) => console.log(`[Notion][DEV] Would add: ${c.title}`));
    return;
  }

  // Production: Add to actual Notion
  const { Client } = require("@notionhq/client");

  const token = process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_DATABASE_ID;

  const client = new Client({ auth: token });

  for (const chat of chats) {
    try {
      console.log(`[Notion] Creating page for: ${chat.title}`);
      const properties = {
        Name: { title: [{ text: { content: chat.title } }] },
      };

      const t0 = Date.now();
      await client.pages.create({
        parent: { database_id: databaseId },
        properties,
      });
      console.log(`[Notion] Created: ${chat.title} in ${Date.now() - t0}ms`);

      // Small delay to avoid rate limiting
      await new Promise((r) => setTimeout(r, 100));
    } catch (error) {
      console.error(`[Notion] Failed to add ${chat.title}:`, error.message);
    }
  }
}

async function runSync() {
  try {
    console.log("[Sync] Starting end-to-end sync...");

    // Get Notion pages
    const notionNames = await getNotionPages();
    console.log(`[Sync] Loaded Notion names: ${notionNames.length}`);

    // Get Telegram chats
    const telegramChats = await filterTelegramChats(chatSubstr);
    console.log(`[Sync] Loaded Telegram chats: ${telegramChats.length}`);

    // Compare and find new chats
    const newChats = [];
    const existingChats = [];

    console.log(`[Telegram] Candidates (${telegramChats.length}):`);
    telegramChats.forEach((c) => console.log(` - ${c.title}`));

    telegramChats.forEach((chat) => {
      const chatName = chat.title.toLowerCase().trim();
      const existsInNotion = notionNames.some(
        (n) => n.toLowerCase().trim() === chatName
      );
      if (existsInNotion) {
        existingChats.push(chat);
      } else {
        newChats.push(chat);
      }
    });

    console.log(`[Notion] Existing (${existingChats.length}):`);
    existingChats.forEach((c) => console.log(` = ${c.title}`));

    console.log(`[Sync] New to add (${newChats.length}):`);
    newChats.forEach((c) => console.log(` + ${c.title}`));

    // Add new chats to Notion
    if (newChats.length > 0) {
      await addChatsToNotion(newChats);
    }

    console.log("[Sync] Sync completed successfully");
  } catch (error) {
    console.error("[Sync] Error in sync:", error.message);
    process.exit(1);
  }
}

// Run the sync
runSync().catch((error) => {
  console.error("Script error:", error);
  process.exit(1);
});

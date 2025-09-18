/**
 * Standalone CommonJS Telegram login runner
 * Avoids ESM/directory import issues with telegram/sessions
 */

const { createInterface } = require("node:readline");
const { TelegramClient } = require("telegram");

// Try multiple paths for StringSession to handle different telegram package structures
let StringSession;
try {
  // First try: direct import from StringSession file
  const StringSessionModule = require("telegram/sessions/StringSession");
  StringSession =
    StringSessionModule.StringSession ||
    StringSessionModule.default ||
    StringSessionModule;
} catch (e1) {
  try {
    // Second try: import from sessions index
    const sessions = require("telegram/sessions");
    StringSession = sessions.StringSession || sessions.default?.StringSession;
  } catch (e2) {
    try {
      // Third try: import from sessions index.js explicitly
      const sessionsIndex = require("telegram/sessions/index.js");
      StringSession =
        sessionsIndex.StringSession || sessionsIndex.default?.StringSession;
    } catch (e3) {
      // Final fallback: try to import from main telegram package
      try {
        const telegram = require("telegram");
        StringSession =
          telegram.StringSession || telegram.sessions?.StringSession;
      } catch (e4) {
        console.error(
          "ERR: Could not import StringSession from telegram package"
        );
        console.error("Tried paths:");
        console.error("  1. telegram/sessions/StringSession -", e1.message);
        console.error("  2. telegram/sessions -", e2.message);
        console.error("  3. telegram/sessions/index.js -", e3.message);
        console.error("  4. telegram (main) -", e4.message);
        process.exit(1);
      }
    }
  }
}

// Validate that StringSession is a constructor
if (typeof StringSession !== "function") {
  console.error("ERR: StringSession is not a constructor function");
  console.error("Got:", typeof StringSession, StringSession);
  process.exit(1);
}

async function main() {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const ask = (prompt) =>
    new Promise((resolve) => {
      process.stdout.write(prompt + "\n");
      rl.question("", (value) => resolve(value.trim()));
    });

  try {
    const apiId = Number(process.env.TELEGRAM_API_ID || 0);
    const apiHash = String(process.env.TELEGRAM_API_HASH || "");

    if (!apiId || !apiHash) {
      console.error("ERR: TELEGRAM_API_ID and TELEGRAM_API_HASH must be set");
      process.exit(1);
    }

    console.log(`[TG] Starting login with API ID: ${apiId}`);

    const client = new TelegramClient(new StringSession(""), apiId, apiHash, {
      connectionRetries: 5,
    });

    const phoneNumber = await ask("PHONE");

    await client.start({
      phoneNumber: async () => phoneNumber,
      phoneCode: async () => await ask("CODE"),
      password: async () => await ask("PASSWORD"),
      onError: (e) => console.error("TG Error:", e),
    });

    const session = client.session.save();
    console.log("SESSION:" + session);
  } catch (error) {
    console.error("ERR:", error);
    process.exit(1);
  } finally {
    rl.close();
  }
}

main().catch((e) => {
  console.error("ERR:", e);
  process.exit(1);
});

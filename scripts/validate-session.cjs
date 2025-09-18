/**
 * Standalone script to validate Telegram session
 * Returns exit code 0 if session is valid, 1 if invalid
 */

const { TelegramClient } = require("telegram");

// Import StringSession with fallbacks
let StringSession;
try {
  const StringSessionModule = require("telegram/sessions/StringSession");
  StringSession =
    StringSessionModule.StringSession ||
    StringSessionModule.default ||
    StringSessionModule;
} catch (e1) {
  try {
    const sessions = require("telegram/sessions");
    StringSession = sessions.StringSession || sessions.default?.StringSession;
  } catch (e2) {
    try {
      const sessionsIndex = require("telegram/sessions/index.js");
      StringSession =
        sessionsIndex.StringSession || sessionsIndex.default?.StringSession;
    } catch (e3) {
      try {
        const telegram = require("telegram");
        StringSession =
          telegram.StringSession || telegram.sessions?.StringSession;
      } catch (e4) {
        console.error("ERR: Could not import StringSession");
        process.exit(1);
      }
    }
  }
}

async function validateSession() {
  try {
    const apiId = Number(process.env.TELEGRAM_API_ID || 0);
    const apiHash = String(process.env.TELEGRAM_API_HASH || "");
    const sessionString = String(process.env.TELEGRAM_SESSION_STRING || "");

    console.log(`[DEBUG] API ID: ${apiId}`);
    console.log(
      `[DEBUG] API Hash: ${
        apiHash ? apiHash.substring(0, 8) + "..." : "MISSING"
      }`
    );
    console.log(
      `[DEBUG] Session String: ${
        sessionString ? sessionString.substring(0, 20) + "..." : "MISSING"
      }`
    );

    if (!apiId || !apiHash || !sessionString) {
      console.log("INVALID: Missing credentials or session");
      process.exit(1);
    }

    const client = new TelegramClient(
      new StringSession(sessionString),
      apiId,
      apiHash,
      {
        connectionRetries: 2,
        timeout: 10000, // 10 second timeout
      }
    );

    // Try to connect and get basic info
    await client.connect();
    const me = await client.getMe();

    if (me && me.id) {
      console.log(`VALID: ${me.firstName || "User"} (ID: ${me.id})`);
      process.exit(0);
    } else {
      console.log("INVALID: Could not get user info");
      process.exit(1);
    }
  } catch (error) {
    console.log(`INVALID: ${error.message}`);
    process.exit(1);
  }
}

validateSession();

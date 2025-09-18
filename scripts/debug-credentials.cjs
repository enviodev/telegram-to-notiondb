/**
 * Debug script to check what credentials are actually stored
 */

const keytar = require("keytar");
const fs = require("node:fs");
const path = require("node:path");
const { app } = require("electron");

const SERVICE = "com.envio.hermescrm";

function k(name) {
  return `${SERVICE}:${name}`;
}

function secretsPath() {
  // Simulate app.getPath('userData') for standalone script
  const os = require("os");
  const appName = "hermes-crm";
  return path.join(
    os.homedir(),
    "Library",
    "Application Support",
    appName,
    "secrets.json"
  );
}

function readFileStore() {
  try {
    const p = secretsPath();
    console.log(`[DEBUG] Checking file store at: ${p}`);
    if (!fs.existsSync(p)) {
      console.log("[DEBUG] File store does not exist");
      return {};
    }
    const raw = fs.readFileSync(p, "utf8");
    const data = JSON.parse(raw) || {};
    console.log("[DEBUG] File store contents:", Object.keys(data));
    return data;
  } catch (e) {
    console.log("[DEBUG] Error reading file store:", e.message);
    return {};
  }
}

async function getSecret(key) {
  console.log(`[DEBUG] Getting secret for key: ${key}`);
  try {
    const v = await keytar.getPassword(SERVICE, key);
    if (v) {
      console.log(`[DEBUG] Found in keytar: ${key} = ${v.substring(0, 20)}...`);
      return v;
    } else {
      console.log(`[DEBUG] Not found in keytar: ${key}`);
    }
  } catch (e) {
    console.log(`[DEBUG] Keytar error for ${key}:`, e.message);
  }

  const store = readFileStore();
  const value = store[key] ?? null;
  if (value) {
    console.log(
      `[DEBUG] Found in file store: ${key} = ${value.substring(0, 20)}...`
    );
  } else {
    console.log(`[DEBUG] Not found in file store: ${key}`);
  }
  return value;
}

async function debugCredentials() {
  console.log("🔍 Debugging Telegram credentials storage...\n");

  // Check all possible keys
  const keys = [
    "TELEGRAM_SESSION_STRING", // Direct keytar key (old way)
    k("TELEGRAM_SESSION_STRING"), // Secure store key (new way)
    k("TELEGRAM_API_ID"),
    k("TELEGRAM_API_HASH"),
  ];

  for (const key of keys) {
    await getSecret(key);
  }

  console.log("\n🔍 Checking all keytar entries...");
  try {
    const credentials = await keytar.findCredentials(SERVICE);
    console.log(
      `[DEBUG] Found ${credentials.length} keytar entries for ${SERVICE}:`
    );
    credentials.forEach((cred) => {
      console.log(`  - ${cred.account}: ${cred.password.substring(0, 20)}...`);
    });
  } catch (e) {
    console.log("[DEBUG] Error listing keytar credentials:", e.message);
  }
}

debugCredentials().catch(console.error);

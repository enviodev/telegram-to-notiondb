#!/usr/bin/env node
/**
 * Development testing script for Telegram login
 * Run this independently to debug login issues without the full Electron app
 *
 * Usage:
 *   TELEGRAM_API_ID=your_id TELEGRAM_API_HASH=your_hash node scripts/test-login.js
 */

const { spawn } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");

const APP_ROOT = path.join(__dirname, "..");
const loginScript = path.join(APP_ROOT, "scripts", "telegram-login.cjs");

console.log("🔧 Testing Telegram login script...");
console.log("📁 APP_ROOT:", APP_ROOT);
console.log("📄 Login script:", loginScript);

if (!fs.existsSync(loginScript)) {
  console.error("❌ Login script not found:", loginScript);
  process.exit(1);
}

// Check environment variables
const apiId = process.env.TELEGRAM_API_ID;
const apiHash = process.env.TELEGRAM_API_HASH;

if (!apiId || !apiHash) {
  console.error("❌ Missing environment variables:");
  console.error("   Set TELEGRAM_API_ID and TELEGRAM_API_HASH");
  console.error(
    "   Example: TELEGRAM_API_ID=12345 TELEGRAM_API_HASH=abcdef node scripts/test-login.js"
  );
  process.exit(1);
}

console.log("✅ API ID:", apiId);
console.log("✅ API Hash:", apiHash.substring(0, 8) + "...");

const nodeBin = process.platform === "win32" ? "node.exe" : "node";

console.log("\n🚀 Spawning login process...");
const child = spawn(nodeBin, [loginScript], {
  env: {
    ...process.env,
    NODE_OPTIONS: "", // Clear any loaders
    TELEGRAM_API_ID: apiId,
    TELEGRAM_API_HASH: apiHash,
  },
  cwd: APP_ROOT,
  stdio: "inherit", // Forward all I/O to parent terminal
});

child.on("error", (error) => {
  console.error("❌ Spawn error:", error);
  process.exit(1);
});

child.on("close", (code) => {
  console.log(`\n🏁 Login process exited with code: ${code}`);
  process.exit(code);
});

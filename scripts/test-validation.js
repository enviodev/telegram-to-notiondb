#!/usr/bin/env node
/**
 * Test script to debug session validation issues
 * Run this to see what's actually stored and being validated
 */

const { spawn } = require("node:child_process");
const path = require("node:path");

const APP_ROOT = path.join(__dirname, "..");

console.log("🔍 Testing session validation...\n");

// Test the validation script directly
console.log("1. Testing validation script...");
const validateScript = path.join(APP_ROOT, "scripts", "validate-session.cjs");

// First, let's see if we have any session data at all
const testEnv = {
  ...process.env,
  TELEGRAM_API_ID: process.env.TELEGRAM_API_ID || "12345",
  TELEGRAM_API_HASH: process.env.TELEGRAM_API_HASH || "test_hash",
  TELEGRAM_SESSION_STRING:
    process.env.TELEGRAM_SESSION_STRING || "test_session",
};

console.log("Environment variables being passed:");
console.log(`  TELEGRAM_API_ID: ${testEnv.TELEGRAM_API_ID}`);
console.log(
  `  TELEGRAM_API_HASH: ${
    testEnv.TELEGRAM_API_HASH
      ? testEnv.TELEGRAM_API_HASH.substring(0, 8) + "..."
      : "MISSING"
  }`
);
console.log(
  `  TELEGRAM_SESSION_STRING: ${
    testEnv.TELEGRAM_SESSION_STRING
      ? testEnv.TELEGRAM_SESSION_STRING.substring(0, 20) + "..."
      : "MISSING"
  }`
);

const child = spawn("node", [validateScript], {
  env: testEnv,
  cwd: APP_ROOT,
  stdio: ["inherit", "pipe", "pipe"],
});

let output = "";
let errorOutput = "";

child.stdout.on("data", (data) => {
  const text = data.toString();
  output += text;
  console.log("STDOUT:", text.trim());
});

child.stderr.on("data", (data) => {
  const text = data.toString();
  errorOutput += text;
  console.log("STDERR:", text.trim());
});

child.on("close", (code) => {
  console.log(`\nValidation script exited with code: ${code}`);
  console.log(`Full output: ${output.trim()}`);
  if (errorOutput) {
    console.log(`Error output: ${errorOutput.trim()}`);
  }

  if (code === 0) {
    console.log("✅ Session is valid");
  } else {
    console.log("❌ Session is invalid");
  }
});

child.on("error", (error) => {
  console.error("❌ Failed to run validation script:", error);
});

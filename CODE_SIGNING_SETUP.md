# Code Signing Setup for Hermes CRM

## Prerequisites

- Apple Developer Account ($99/year)
- Xcode installed from Mac App Store

## Step 1: Get Developer Certificate

### Option A: Through Xcode (Easiest)

1. Open Xcode
2. Go to Xcode → Preferences → Accounts
3. Add your Apple ID
4. Select your team
5. Click "Manage Certificates"
6. Click "+" → "Developer ID Application"

### Option B: Through Developer Portal

1. Go to [developer.apple.com](https://developer.apple.com)
2. Sign in → Certificates, Identifiers & Profiles
3. Create new "Developer ID Application" certificate
4. Download and install it

## Step 2: Update package.json

Add your certificate info to the build configuration:

```json
{
  "build": {
    "appId": "com.envio.hermescrm",
    "productName": "Hermes CRM",
    "mac": {
      "identity": "Developer ID Application: Your Name (TEAM_ID)",
      "hardenedRuntime": true,
      "entitlements": "build/entitlements.mac.plist",
      "entitlementsInherit": "build/entitlements.mac.plist"
    }
  }
}
```

## Step 3: Create Entitlements File

Create `build/entitlements.mac.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>com.apple.security.cs.allow-jit</key>
    <true/>
    <key>com.apple.security.cs.allow-unsigned-executable-memory</key>
    <true/>
    <key>com.apple.security.cs.disable-library-validation</key>
    <true/>
    <key>com.apple.security.keychain-access-groups</key>
    <array>
        <string>$(AppIdentifierPrefix)com.envio.hermescrm</string>
    </array>
</dict>
</plist>
```

## Step 4: Build Signed App

```bash
# Set your certificate name
export CSC_NAME="Developer ID Application: Your Name (TEAM_ID)"

# Build with signing
pnpm run build
```

## Step 5: Notarization (Required for macOS 10.15+)

Add to package.json:

```json
{
  "build": {
    "afterSign": "scripts/notarize.js",
    "mac": {
      "notarize": {
        "teamId": "YOUR_TEAM_ID"
      }
    }
  }
}
```

Create `scripts/notarize.js`:

```javascript
const { notarize } = require("electron-notarize");

exports.default = async function notarizing(context) {
  const { electronPlatformName, appOutDir } = context;
  if (electronPlatformName !== "darwin") {
    return;
  }

  const appName = context.packager.appInfo.productFilename;

  return await notarize({
    appBundleId: "com.envio.hermescrm",
    appPath: `${appOutDir}/${appName}.app`,
    appleId: process.env.APPLE_ID,
    appleIdPassword: process.env.APPLE_ID_PASSWORD,
    teamId: process.env.APPLE_TEAM_ID,
  });
};
```

## Environment Variables

Set these in your build environment:

```bash
export APPLE_ID="your-apple-id@email.com"
export APPLE_ID_PASSWORD="app-specific-password"
export APPLE_TEAM_ID="YOUR_TEAM_ID"
export CSC_NAME="Developer ID Application: Your Name (TEAM_ID)"
```

## Quick Test

```bash
# Check if certificate is installed
security find-identity -v -p codesigning

# Build signed app
pnpm run build
```

---

**Cost:** $99/year for Apple Developer Program
**Time:** ~30 minutes setup + 15 minutes per build
**Benefit:** No security warnings, professional distribution

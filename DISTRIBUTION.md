# Hermes CRM - macOS Distribution Guide

## 📦 Files to Share

**For Apple Silicon Macs (M1/M2/M3/M4):**

- `Hermes-CRM-0.0.0-arm64.dmg` (96 MB)

**For Intel Macs:**

- `Hermes-CRM-0.0.0-x64.dmg` (102 MB)

## 🚀 Installation Instructions for Recipients

1. **Download** the appropriate DMG file for your Mac
2. **Double-click** the DMG file to mount it
3. **Drag "Hermes CRM"** to the Applications folder
4. **Open** the app from Applications

## ⚠️ Security Warning (Expected)

Since the app is unsigned, macOS will show security warnings:

### First Launch Warning

- macOS may say "Hermes CRM is damaged and can't be opened"
- **This is normal for unsigned apps**

### How to Fix:

1. **Right-click** on "Hermes CRM.app" in Applications
2. Select **"Open"** from the context menu
3. Click **"Open"** in the security dialog
4. The app will launch and be trusted for future use

### Alternative Method:

1. Go to **System Preferences/Settings** → **Security & Privacy**
2. Look for a message about "Hermes CRM was blocked"
3. Click **"Open Anyway"**

## 🔧 Troubleshooting

### App Won't Open

If the app still won't open after following the security steps:

1. **Check System Requirements:**

   - macOS 10.15 (Catalina) or later
   - Apple Silicon: Use ARM64 version
   - Intel Mac: Use x64 version

2. **Clear Quarantine Attribute:**
   Open Terminal and run:

   ```bash
   xattr -cr "/Applications/Hermes CRM.app"
   ```

3. **Check Console for Errors:**
   - Open Console.app
   - Look for "Hermes CRM" errors
   - Share any error messages for debugging

### Node.js Issues

If you see Node.js related errors:

- The app includes its own Node.js runtime
- No need to install Node.js separately
- If issues persist, try restarting your Mac

## 📋 App Features

- ✅ **Telegram Authentication** - Secure login with your Telegram account
- ✅ **Notion Integration** - Sync chats to your Notion database
- ✅ **Session Management** - Automatic login after first setup
- ✅ **Mock Mode** - Test without real API calls
- ✅ **Secure Storage** - Credentials stored in macOS Keychain

## 🆘 Need Help?

If you encounter issues:

1. Try the troubleshooting steps above
2. Check that you're using the correct version (ARM64 vs x64)
3. Ensure macOS is up to date
4. Contact the developer with specific error messages

---

**Note:** This is a development build. For production use, the app would be code-signed with an Apple Developer certificate to avoid security warnings.

# Quick Fix for "Hermes CRM is damaged" Error

## For the User Getting the Error:

### Step 1: Install the App

1. Open the DMG file
2. Drag "Hermes CRM" to Applications folder
3. **Don't try to open it yet**

### Step 2: Remove Quarantine (Choose One Method)

#### Method A: Terminal Command (Recommended)

1. Open **Terminal** (Applications → Utilities → Terminal)
2. Copy and paste this exact command:

```bash
xattr -cr "/Applications/Hermes CRM.app"
```

3. Press Enter
4. Now try opening the app from Applications

#### Method B: Right-Click Method

1. Go to Applications folder
2. Find "Hermes CRM"
3. **Right-click** (not double-click) on the app
4. Select "Open" from the menu
5. Click "Open" in the security dialog

#### Method C: System Settings

1. Try to open the app (it will fail)
2. Go to System Settings → Privacy & Security
3. Scroll down to find "Hermes CRM was blocked"
4. Click "Open Anyway"

### Step 3: Test

The app should now open normally. Once it opens the first time, it will work normally from then on.

---

**Why this happens:** macOS blocks unsigned apps downloaded from the internet for security. This is normal and expected for development apps.

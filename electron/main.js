import { app, BrowserWindow, ipcMain } from 'electron';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadNotion, saveNotion, loadTelegram, saveTelegram } from './secure-store';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
// keytar imported in secure-store.ts
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
// Set APP_ROOT correctly for both dev and packaged app
if (app.isPackaged) {
    // In packaged app, __dirname points to app.asar/dist-electron
    // We need to go up to the app.asar root
    process.env.APP_ROOT = path.join(__dirname, '..');
}
else {
    // In development, go up from dist-electron to project root
    process.env.APP_ROOT = path.join(__dirname, '..');
}
// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron');
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist');
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST;
let win;
const syncChildren = new Map();
function createWindow() {
    win = new BrowserWindow({
        width: 1200,
        height: 800,
        show: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.mjs'),
        },
    });
    if (VITE_DEV_SERVER_URL)
        win.loadURL(VITE_DEV_SERVER_URL);
    else
        win.loadFile(path.join(RENDERER_DIST, 'index.html'));
}
// IPC: credentials
ipcMain.handle('creds:saveNotion', async (_e, creds) => { await saveNotion(creds); return true; });
ipcMain.handle('creds:loadNotion', async () => await loadNotion());
ipcMain.handle('creds:saveTelegram', async (_e, creds) => { await saveTelegram(creds); return true; });
ipcMain.handle('creds:loadTelegram', async () => await loadTelegram());
// IPC: validate telegram session
ipcMain.handle('tg:validate', async (_event) => {
    const tgCreds = await loadTelegram();
    if (!tgCreds || !tgCreds.apiId || !tgCreds.apiHash || !tgCreds.sessionString) {
        return { valid: false, reason: 'Missing credentials' };
    }
    const nodeBin = process.platform === 'win32' ? 'node.exe' : 'node';
    const validateScript = path.join(process.env.APP_ROOT, 'scripts', 'validate-session.cjs');
    if (!fs.existsSync(validateScript)) {
        return { valid: false, reason: 'Validation script not found' };
    }
    return new Promise((resolve) => {
        const child = spawn(nodeBin, [validateScript], {
            env: {
                ...process.env,
                NODE_OPTIONS: '',
                TELEGRAM_API_ID: tgCreds.apiId,
                TELEGRAM_API_HASH: tgCreds.apiHash,
                TELEGRAM_SESSION_STRING: tgCreds.sessionString,
            },
            cwd: process.env.APP_ROOT,
        });
        let output = '';
        child.stdout.setEncoding('utf8');
        child.stdout.on('data', (data) => {
            output += data;
        });
        child.on('close', (code) => {
            const message = output.trim();
            if (code === 0) {
                resolve({ valid: true, message });
            }
            else {
                resolve({ valid: false, reason: message });
            }
        });
        child.on('error', (error) => {
            resolve({ valid: false, reason: `Validation failed: ${error.message}` });
        });
        // Timeout after 15 seconds
        setTimeout(() => {
            if (!child.killed) {
                child.kill('SIGTERM');
                resolve({ valid: false, reason: 'Validation timeout' });
            }
        }, 15000);
    });
});
// IPC: start sync
ipcMain.handle('sync:start', async (event, chatSubstr) => {
    const webContents = event.sender;
    const senderId = webContents.id;
    const notion = await loadNotion();
    if (!notion)
        throw new Error('Notion credentials not set');
    const telegram = await loadTelegram();
    const dev = !!VITE_DEV_SERVER_URL;
    let runner;
    if (dev) {
        const notionTs = path.join(process.env.APP_ROOT, 'src', 'app-logic', 'notion-client.ts');
        const credsTs = path.join(process.env.APP_ROOT, 'src', 'app-logic', 'credentials.ts');
        const telegramTs = path.join(process.env.APP_ROOT, 'src', 'app-logic', 'telegram-client.ts');
        runner = `
      (async () => {
        process.env.DEV_MODE = process.env.DEV_MODE ?? 'true';
        const { provideNotionCredentials, provideTelegramCredentials } = await import(${JSON.stringify('file://' + credsTs)});
        // ensure telegram module side-effect loads only when needed (dynamic import in logic still used)
        await import(${JSON.stringify('file://' + telegramTs)});
        const { addNewChatsToNotion } = await import(${JSON.stringify('file://' + notionTs)});
        provideNotionCredentials({ token: process.env.NOTION_TOKEN!, databaseId: process.env.NOTION_DATABASE_ID! });
        provideTelegramCredentials({ apiId: process.env.TELEGRAM_API_ID || '', apiHash: process.env.TELEGRAM_API_HASH || '', sessionString: process.env.TELEGRAM_SESSION_STRING || '' });
        await addNewChatsToNotion(${JSON.stringify(chatSubstr)});
      })().catch((e) => { console.error(e); process.exit(1); });
    `;
    }
    else {
        const logicEntry = path.join(process.env.APP_ROOT, 'app-logic-dist', 'notion-client.js');
        if (!fs.existsSync(logicEntry)) {
            webContents.send('sync:log', '[Build] Building app logic...');
            await new Promise((resolve, reject) => {
                const child = spawn(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['run', 'build:logic'], { cwd: process.env.APP_ROOT, env: process.env });
                child.stdout.on('data', (d) => webContents.send('sync:log', String(d)));
                child.stderr.on('data', (d) => webContents.send('sync:log', 'ERR: ' + String(d)));
                child.on('close', (code) => code === 0 ? resolve() : reject(new Error('Logic build failed')));
            });
        }
        runner = `
      (async () => {
        process.env.DEV_MODE = process.env.DEV_MODE ?? 'true';
        const { addNewChatsToNotion } = await import(${JSON.stringify('file://' + logicEntry)});
        await addNewChatsToNotion(${JSON.stringify(chatSubstr)});
      })().catch((e) => { console.error(e); process.exit(1); });
    `;
    }
    const nodeBin = process.platform === 'win32' ? 'node.exe' : 'node';
    let args;
    if (dev) {
        const tsNodeEsm = require.resolve('ts-node/esm.mjs');
        const registerCode = `import { register } from "node:module"; import { pathToFileURL } from "node:url"; register(${JSON.stringify(tsNodeEsm)}, pathToFileURL(${JSON.stringify(process.env.APP_ROOT + '/')}));`;
        const dataUrl = 'data:text/javascript,' + encodeURIComponent(registerCode);
        args = ['--no-warnings', '--no-deprecation', '--import', dataUrl, '-e', runner];
    }
    else {
        args = ['-e', runner];
    }
    const child = spawn(nodeBin, args, {
        env: {
            ...process.env,
            NOTION_TOKEN: notion.token,
            NOTION_DATABASE_ID: notion.databaseId,
            ...(telegram ? { TELEGRAM_API_ID: telegram.apiId, TELEGRAM_API_HASH: telegram.apiHash, TELEGRAM_SESSION_STRING: telegram.sessionString } : {}),
            TS_NODE_TRANSPILE_ONLY: '1'
        },
        cwd: process.env.APP_ROOT,
    });
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => webContents.send('sync:log', String(d)));
    child.stderr.on('data', (d) => webContents.send('sync:log', 'ERR: ' + String(d)));
    const prev = syncChildren.get(senderId);
    if (prev && !prev.killed) {
        try {
            prev.kill('SIGTERM');
        }
        catch { }
    }
    syncChildren.set(senderId, child);
    return await new Promise((resolve) => {
        child.on('close', (code) => { syncChildren.delete(senderId); resolve(code === 0); });
    });
});
ipcMain.handle('sync:stop', async (event) => {
    const senderId = event.sender.id;
    const child = syncChildren.get(senderId);
    if (!child)
        return false;
    try {
        event.sender.send('sync:log', '[Sync] Cancel requested...');
        child.kill('SIGTERM');
        const done = await new Promise((resolve) => { const t = setTimeout(() => resolve(false), 3000); child.once('exit', () => { clearTimeout(t); resolve(true); }); });
        if (!done && !child.killed) {
            try {
                child.kill('SIGKILL');
            }
            catch { }
        }
    }
    finally {
        syncChildren.delete(senderId);
    }
    return true;
});
let tgChild = null;
// Removed unused tgPendingResolver
ipcMain.handle('tg:login:start', async (event) => {
    if (tgChild && !tgChild.killed)
        return false;
    const webContents = event.sender;
    // Ensure API credentials are set
    const tgCreds = await loadTelegram();
    if (!tgCreds || !tgCreds.apiId || !tgCreds.apiHash) {
        webContents.send('sync:log', 'ERR: Set Telegram API ID and API Hash, then try login again.');
        return false;
    }
    const nodeBin = process.platform === 'win32' ? 'node.exe' : 'node';
    const loginScript = path.join(process.env.APP_ROOT, 'scripts', 'telegram-login.cjs');
    // Check if login script exists
    if (!fs.existsSync(loginScript)) {
        webContents.send('sync:log', `ERR: Login script not found at ${loginScript}`);
        return false;
    }
    webContents.send('sync:log', '[TG] Login flow starting...');
    // Spawn pure Node.js with CommonJS script - no ts-node, no ESM loaders
    tgChild = spawn(nodeBin, [loginScript], {
        env: {
            ...process.env,
            NODE_OPTIONS: '', // Clear any inherited loaders
            TELEGRAM_API_ID: tgCreds.apiId,
            TELEGRAM_API_HASH: tgCreds.apiHash
        },
        cwd: process.env.APP_ROOT
    });
    tgChild.stdout?.setEncoding('utf8');
    tgChild.stderr?.setEncoding('utf8');
    tgChild.stdout?.on('data', (d) => {
        const s = String(d).trim();
        if (s === 'PHONE')
            webContents.send('tg:prompt', { field: 'phone' });
        else if (s === 'CODE')
            webContents.send('tg:prompt', { field: 'code' });
        else if (s === 'PASSWORD')
            webContents.send('tg:prompt', { field: 'password' });
        else if (s.startsWith('SESSION:')) {
            const session = s.slice('SESSION:'.length);
            webContents.send('tg:session', session);
            (async () => {
                try {
                    // Save session using the secure store system for consistency
                    const currentCreds = await loadTelegram();
                    if (currentCreds) {
                        await saveTelegram({ ...currentCreds, sessionString: session });
                        webContents.send('sync:log', '[TG] Session saved successfully');
                    }
                    else {
                        webContents.send('sync:log', 'ERR: Could not load current Telegram credentials to save session');
                    }
                }
                catch (e) {
                    webContents.send('sync:log', 'ERR: Session save failed: ' + e.message);
                }
            })();
        }
        else if (s) {
            webContents.send('sync:log', `[TG] ${s}`);
        }
    });
    tgChild.stderr?.on('data', (d) => {
        webContents.send('sync:log', 'ERR: ' + String(d));
    });
    tgChild.on('error', (e) => {
        webContents.send('sync:log', 'ERR: spawn failed: ' + e.message);
    });
    tgChild.on('close', () => { tgChild = null; });
    return true;
});
ipcMain.handle('tg:login:answer', async (_event, value) => {
    if (!tgChild)
        return false;
    try {
        tgChild.stdin?.write(value + '\n');
        return true;
    }
    catch {
        return false;
    }
});
// IPC: set dev mode
ipcMain.handle('dev:setMode', async (_event, devMode) => {
    process.env.DEV_MODE = String(devMode);
    console.log(`[Dev] DEV_MODE set to: ${devMode}`);
    return true;
});
// IPC: debug credentials (dev only)
ipcMain.handle('dev:debugCredentials', async (_event) => {
    const tgCreds = await loadTelegram();
    return {
        hasApiId: !!tgCreds?.apiId,
        hasApiHash: !!tgCreds?.apiHash,
        hasSession: !!tgCreds?.sessionString,
        apiIdLength: tgCreds?.apiId?.length || 0,
        apiHashLength: tgCreds?.apiHash?.length || 0,
        sessionLength: tgCreds?.sessionString?.length || 0,
        sessionPreview: tgCreds?.sessionString ? tgCreds.sessionString.substring(0, 20) + '...' : 'MISSING'
    };
});
// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => { if (process.platform !== 'darwin') {
    app.quit();
    win = null;
} });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0)
    createWindow(); });
app.whenReady().then(createWindow);

import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import './App.css';
function SecretInput({ label, value, onChange, placeholder }) {
    const [show, setShow] = useState(false);
    return (_jsxs("div", { className: "field", children: [_jsx("label", { children: label }), _jsxs("div", { className: "input-wrap", children: [_jsx("input", { type: show ? 'text' : 'password', value: value, placeholder: placeholder, onChange: (e) => onChange(e.currentTarget.value) }), _jsx("button", { type: "button", className: "icon-btn", onClick: () => setShow(s => !s), "aria-label": "Toggle visibility", children: show ? '🙈' : '👁️' })] })] }));
}
function Header({ view, onSettings, onHome, onLogin }) {
    return (_jsxs("div", { className: "header", children: [_jsx("div", { className: "title", children: "Hermes CRM" }), _jsxs("div", { className: "actions", children: [view === 'settings' && (_jsx("button", { className: "icon-btn", "aria-label": "Back", onClick: onHome, title: "Back to Sync", children: "\u2190" })), view === 'sync' && (_jsxs(_Fragment, { children: [_jsx("button", { className: "icon-btn", "aria-label": "Re-login", onClick: onLogin, title: "Login with Telegram", children: "login" }), _jsx("button", { className: "icon-btn", "aria-label": "Settings", onClick: onSettings, title: "Settings", children: "\u2699\uFE0F" })] }))] })] }));
}
function DevMenu({ currentView, onViewChange, sessionValid, onSessionOverride }) {
    const isDev = import.meta.env.DEV;
    const [devMode, setDevMode] = useState(() => {
        // Initialize from localStorage or default to true
        const stored = localStorage.getItem('DEV_MODE');
        return stored !== null ? stored === 'true' : true;
    });
    const [isExpanded, setIsExpanded] = useState(() => {
        // Initialize from localStorage or default to false (collapsed)
        const stored = localStorage.getItem('DEV_MENU_EXPANDED');
        return stored !== null ? stored === 'true' : false;
    });
    if (!isDev)
        return null;
    const toggleExpanded = () => {
        const newExpanded = !isExpanded;
        setIsExpanded(newExpanded);
        localStorage.setItem('DEV_MENU_EXPANDED', String(newExpanded));
    };
    const toggleDevMode = async () => {
        const newDevMode = !devMode;
        setDevMode(newDevMode);
        localStorage.setItem('DEV_MODE', String(newDevMode));
        // Send the new DEV_MODE to the main process
        try {
            await window.api.setDevMode(newDevMode);
        }
        catch (error) {
            console.warn('Could not update DEV_MODE in main process:', error);
        }
    };
    if (!isExpanded) {
        // Collapsed state - just a small toggle button
        return (_jsx("div", { className: "dev-menu-collapsed", children: _jsx("button", { className: "dev-toggle-btn", onClick: toggleExpanded, title: `Dev Menu - ${currentView} | ${devMode ? 'Mock' : 'Live'} | Session: ${sessionValid === null ? 'Checking' : sessionValid ? 'Valid' : 'Invalid'}`, children: "\uD83D\uDEE0\uFE0F" }) }));
    }
    return (_jsxs("div", { className: "dev-menu", children: [_jsxs("div", { className: "dev-menu-header", children: [_jsx("div", { className: "dev-menu-title", children: "\uD83D\uDEE0\uFE0F Dev Navigation" }), _jsx("button", { className: "dev-close-btn", onClick: toggleExpanded, title: "Collapse dev menu", children: "\u00D7" })] }), _jsxs("div", { className: "dev-menu-status", children: ["Session: ", sessionValid === null ? '🔄 Checking' : sessionValid ? '✅ Valid' : '❌ Invalid'] }), _jsxs("div", { className: "dev-menu-status", children: ["DEV_MODE: ", devMode ? '🧪 Mock' : '🌐 Live'] }), _jsxs("div", { className: "dev-menu-buttons", children: [_jsx("button", { className: `dev-btn ${currentView === 'login' ? 'active' : ''}`, onClick: () => onViewChange('login'), children: "Login" }), _jsx("button", { className: `dev-btn ${currentView === 'sync' ? 'active' : ''}`, onClick: () => onViewChange('sync'), children: "Sync" }), _jsx("button", { className: `dev-btn ${currentView === 'settings' ? 'active' : ''}`, onClick: () => onViewChange('settings'), children: "Settings" })] }), _jsxs("div", { className: "dev-menu-section", children: [_jsx("div", { className: "dev-menu-subtitle", children: "Mode Toggle:" }), _jsx("button", { className: `dev-btn-toggle ${devMode ? 'mock' : 'live'}`, onClick: toggleDevMode, children: devMode ? '🧪 Switch to Live' : '🌐 Switch to Mock' })] }), _jsxs("div", { className: "dev-menu-section", children: [_jsx("div", { className: "dev-menu-subtitle", children: "Debug:" }), _jsx("button", { className: "dev-btn-small", onClick: async () => {
                            try {
                                const debug = await window.api.debugCredentials();
                                console.log('🔍 Credential Debug Info:', debug);
                                alert(`Credentials Debug:\n\nAPI ID: ${debug.hasApiId ? `✅ (${debug.apiIdLength} chars)` : '❌ Missing'}\nAPI Hash: ${debug.hasApiHash ? `✅ (${debug.apiHashLength} chars)` : '❌ Missing'}\nSession: ${debug.hasSession ? `✅ (${debug.sessionLength} chars)` : '❌ Missing'}\n\nSession Preview: ${debug.sessionPreview}`);
                            }
                            catch (e) {
                                console.error('Debug failed:', e);
                                alert('Debug failed: ' + e.message);
                            }
                        }, children: "\uD83D\uDD0D Debug Creds" })] }), onSessionOverride && (_jsxs("div", { className: "dev-menu-section", children: [_jsx("div", { className: "dev-menu-subtitle", children: "Session Override:" }), _jsxs("div", { className: "dev-menu-buttons", children: [_jsx("button", { className: "dev-btn-small", onClick: () => onSessionOverride(null), children: "\uD83D\uDD04 Checking" }), _jsx("button", { className: "dev-btn-small", onClick: () => onSessionOverride(true), children: "\u2705 Valid" }), _jsx("button", { className: "dev-btn-small", onClick: () => onSessionOverride(false), children: "\u274C Invalid" })] })] }))] }));
}
function App() {
    const [notionToken, setNotionToken] = useState('');
    const [notionDb, setNotionDb] = useState('');
    const [apiId, setApiId] = useState('');
    const [apiHash, setApiHash] = useState('');
    const [session, setSession] = useState('');
    const [tgPrompt, setTgPrompt] = useState(null);
    const [tgInput, setTgInput] = useState('');
    const [chatSubstr, setChatSubstr] = useState('acme');
    const [logs, setLogs] = useState([]);
    const [syncing, setSyncing] = useState(false);
    const [view, setView] = useState('login');
    const [sessionValid, setSessionValid] = useState(null); // null = checking
    const [validationMessage, setValidationMessage] = useState('');
    const logsRef = useRef(null);
    useEffect(() => {
        const un = window.api.onSyncLog((line) => {
            // If we're on Settings and TG/login emits logs, auto-switch to Sync to display them
            if (view === 'settings' && (line.startsWith('[TG]') || line.startsWith('ERR:') || line.startsWith('[Sync]'))) {
                setView('sync');
            }
            setLogs((prev) => [...prev, line]);
        });
        (async () => {
            // Load credentials
            const n = await window.api.loadNotion();
            if (n) {
                setNotionToken(n.token);
                setNotionDb(n.databaseId);
            }
            const t = await window.api.loadTelegram();
            if (t) {
                setApiId(t.apiId);
                setApiHash(t.apiHash);
                setSession(t.sessionString);
            }
            // Check if we have a valid Telegram session
            try {
                const validation = await window.api.validateTelegramSession();
                setSessionValid(validation.valid);
                setValidationMessage(validation.message || validation.reason || '');
                if (validation.valid) {
                    setView('sync'); // Skip login page if session is valid
                }
                else {
                    setView('login'); // Show login page if session is invalid
                }
            }
            catch (error) {
                setSessionValid(false);
                setValidationMessage('Session validation failed');
                setView('login');
            }
        })();
        return () => { un(); };
    }, []);
    // Auto-scroll logs to bottom on new entries
    useEffect(() => {
        const el = logsRef.current;
        if (!el)
            return;
        el.scrollTop = el.scrollHeight;
    }, [logs]);
    const saveNotionCreds = async () => { await window.api.saveNotion({ token: notionToken, databaseId: notionDb }); };
    const saveTelegramCreds = async () => { await window.api.saveTelegram({ apiId, apiHash, sessionString: session }); };
    // Telegram login funnel
    useEffect(() => {
        const offPrompt = window.api.onTgPrompt((p) => { setTgPrompt(p.field); setTgInput(''); });
        const offSession = window.api.onTgSession((s) => {
            setSession(s);
            setTgPrompt(null);
            setTgInput('');
            setSessionValid(true);
            setView('sync'); // Navigate to sync page after successful login
            setLogs((prev) => [...prev, '[TG] Login successful! Session saved.']);
        });
        return () => { offPrompt(); offSession(); };
    }, []);
    const startTgLogin = async () => {
        if (!apiId || !apiHash) {
            setLogs((prev) => [...prev, 'ERR: Please set Telegram API ID and API Hash first']);
            return;
        }
        await saveTelegramCreds();
        setLogs([]); // Clear logs for fresh login flow
        setLogs((prev) => [...prev, '[TG] Initiating Telegram login...']);
        await window.api.startTelegramLogin();
    };
    const submitTgAnswer = async () => {
        if (!tgPrompt)
            return;
        await window.api.answerTelegramLogin(tgInput);
        setTgInput('');
    };
    const startSync = async () => {
        setLogs([]);
        setSyncing(true);
        try {
            await saveNotionCreds();
            await saveTelegramCreds();
            const ok = await window.api.startSync(chatSubstr);
            setLogs((prev) => [...prev, ok ? 'Sync completed.' : 'Sync failed.']);
        }
        catch (e) {
            setLogs((prev) => [...prev, 'Error: ' + String(e?.message ?? e)]);
        }
        finally {
            setSyncing(false);
        }
    };
    const stopSync = async () => {
        const ok = await window.api.stopSync();
        if (ok)
            setLogs((prev) => [...prev, '[Sync] Cancelled by user']);
        setSyncing(false);
    };
    // Dev helper to override session state for testing
    const handleSessionOverride = (valid) => {
        setSessionValid(valid);
        if (valid === null) {
            setValidationMessage('Checking...');
        }
        else if (valid) {
            setValidationMessage('Dev Override: Session Valid');
            setView('sync');
        }
        else {
            setValidationMessage('Dev Override: Session Invalid');
            setView('login');
        }
    };
    const stripAnsi = (s) => s.replace(/\u001b\[[0-9;]*m/g, '');
    const classify = (s) => {
        const t = s.trim();
        if (t.startsWith('ERR:') || /\berror\b/i.test(t))
            return 'log-err';
        if (t.includes('[WARN]'))
            return 'log-warn';
        if (t.includes('[Telegram]'))
            return 'log-telegram';
        if (t.includes('[Notion]'))
            return 'log-notion';
        if (t.includes('[Sync]'))
            return 'log-sync';
        if (t.includes('[INFO]'))
            return 'log-info';
        if (t.startsWith('+'))
            return 'log-add';
        if (t.startsWith('='))
            return 'log-existing';
        if (t.startsWith('-'))
            return 'log-candidate';
        return 'log-default';
    };
    const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const renderHighlighted = (text) => {
        const hit = chatSubstr.trim();
        if (!hit)
            return text;
        const parts = text.split(new RegExp(`(${escapeRegExp(hit)})`, 'ig'));
        return parts.map((p, i) => (i % 2 === 1 ? (_jsx("span", { className: "log-hit", children: p }, `hit-${i}`)) : (_jsx("span", { children: p }, `txt-${i}`))));
    };
    const renderTokens = (raw) => {
        const s = stripAnsi(raw);
        const re = /\[(\d{4}-\d{2}-\d{2}T[^\]]+)\]|\[(INFO|WARN|ERROR|DEBUG)\]/g;
        const nodes = [];
        let last = 0;
        let m;
        while ((m = re.exec(s))) {
            if (m.index > last)
                nodes.push(renderHighlighted(s.slice(last, m.index)));
            if (m[1]) {
                nodes.push(_jsxs("span", { className: "log-ts", children: ["[", m[1], "]"] }, `ts-${m.index}`));
            }
            else if (m[2]) {
                const lvl = m[2].toLowerCase();
                nodes.push(_jsxs("span", { className: `log-level log-level-${lvl}`, children: ["[", m[2], "]"] }, `lvl-${m.index}`));
            }
            last = re.lastIndex;
        }
        if (last < s.length)
            nodes.push(renderHighlighted(s.slice(last)));
        return nodes;
    };
    return (_jsxs("main", { id: "root", children: [_jsx(DevMenu, { currentView: view, onViewChange: setView, sessionValid: sessionValid, onSessionOverride: handleSessionOverride }), _jsx(Header, { view: view, onSettings: () => setView('settings'), onHome: () => setView('sync'), onLogin: () => setView('login') }), sessionValid === null ? (_jsx("div", { className: "container", children: _jsx("section", { className: "card", children: _jsxs("div", { className: "loading", children: [_jsx("h2", { children: "\uD83D\uDD0D Checking Telegram Session..." }), _jsx("p", { children: "Please wait while we validate your authentication." })] }) }) })) : view === 'login' ? (_jsx("div", { className: "container", children: _jsx("section", { className: "card", children: _jsxs("div", { className: "login-hero", children: [_jsx("h1", { children: "Connect to Telegram" }), _jsx("p", { children: "To sync your Telegram chats with Notion, you need to authenticate with Telegram first." }), !sessionValid && validationMessage && (_jsx("div", { className: "validation-message", children: _jsxs("p", { children: [_jsx("strong", { children: "Session Status:" }), " ", validationMessage] }) })), _jsxs("div", { className: "login-form", children: [_jsxs("div", { className: "field", children: [_jsx("label", { children: "Telegram API ID" }), _jsx("input", { placeholder: "Your Telegram API ID", value: apiId, onChange: (e) => setApiId(e.currentTarget.value) })] }), _jsx(SecretInput, { label: "Telegram API Hash", value: apiHash, onChange: setApiHash, placeholder: "Your Telegram API Hash" }), _jsx("div", { className: "login-actions", children: _jsx("button", { className: "telegram-login-btn", onClick: startTgLogin, disabled: !apiId || !apiHash, children: "Login with Telegram" }) }), tgPrompt && (_jsx("div", { className: "prompt-section", children: _jsxs("div", { className: "field", children: [_jsx("label", { children: tgPrompt === 'phone' ? '📞 Enter your phone number' :
                                                        tgPrompt === 'code' ? '🔐 Enter verification code' :
                                                            '🔒 Enter your 2FA password' }), _jsx("input", { autoFocus: true, type: tgPrompt === 'password' ? 'password' : 'text', placeholder: tgPrompt === 'phone' ? '+1234567890' :
                                                        tgPrompt === 'code' ? '12345' :
                                                            'Your 2FA password', value: tgInput, onChange: (e) => setTgInput(e.currentTarget.value), onKeyDown: (e) => { if (e.key === 'Enter')
                                                        submitTgAnswer(); } }), _jsx("button", { onClick: submitTgAnswer, disabled: !tgInput.trim(), children: "Submit" })] }) })), logs.length > 0 && (_jsxs("div", { className: "login-logs", children: [_jsx("h3", { children: "Login Status" }), _jsx("div", { className: "logs", style: { maxHeight: '200px' }, children: logs.map((l, i) => (_jsx("div", { className: `log-line ${classify(l)}`, children: renderTokens(l) }, i))) })] }))] })] }) }) })) : view === 'settings' ? (_jsxs("div", { className: "container", children: [_jsxs("section", { className: "card", children: [_jsx("h2", { children: "Notion Credentials" }), _jsx(SecretInput, { label: "Integration Token", value: notionToken, onChange: setNotionToken, placeholder: "Notion token" }), _jsx(SecretInput, { label: "Database ID", value: notionDb, onChange: setNotionDb, placeholder: "Notion database ID" }), _jsx("button", { onClick: saveNotionCreds, children: "Save Notion" })] }), _jsxs("section", { className: "card", children: [_jsx("h2", { children: "Telegram Status" }), _jsx("div", { className: "status-info", children: sessionValid ? (_jsxs("div", { className: "status-valid", children: ["\u2705 ", _jsx("strong", { children: "Connected:" }), " ", validationMessage, _jsx("br", {}), _jsx("button", { onClick: () => setView('login'), className: "secondary-btn", children: "Re-authenticate" })] })) : (_jsxs("div", { className: "status-invalid", children: ["\u274C ", _jsx("strong", { children: "Not Connected:" }), " ", validationMessage || 'No valid session', _jsx("br", {}), _jsx("button", { onClick: () => setView('login'), className: "primary-btn", children: "Login with Telegram" })] })) })] })] })) : (_jsx("div", { className: "container", children: _jsxs("section", { className: "card", children: [_jsx("h2", { children: "Sync" }), _jsxs("form", { className: "row", onSubmit: (e) => { e.preventDefault(); if (!syncing && chatSubstr.trim())
                                startSync(); }, children: [_jsx("input", { placeholder: "Company name (used to match chat titles, e.g. 'Acme <> Partner')", value: chatSubstr, onChange: (e) => setChatSubstr(e.currentTarget.value) }), syncing ? (_jsxs(_Fragment, { children: [_jsx("button", { onClick: stopSync, children: "Stop" }), _jsx("button", { type: "button", onClick: startSync, disabled: true, children: "Syncing..." })] })) : (_jsx("button", { type: "submit", disabled: !chatSubstr.trim(), children: "Sync \u21A9\uFE0E" }))] }), _jsx("div", { className: "logs", ref: logsRef, children: logs.length === 0 ? (_jsx("em", { children: "No logs yet" })) : (logs.map((l, i) => (_jsx("div", { className: `log-line ${classify(l)}`, children: renderTokens(l) }, i)))) })] }) }))] }));
}
export default App;

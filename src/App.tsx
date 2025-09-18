import { useEffect, useRef, useState } from 'react'
import './App.css'

function SecretInput({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className="field">
      <label>{label}</label>
      <div className="input-wrap">
        <input type={show ? 'text' : 'password'} value={value} placeholder={placeholder} onChange={(e) => onChange(e.currentTarget.value)} />
        <button type="button" className="icon-btn" onClick={() => setShow(s => !s)} aria-label="Toggle visibility">{show ? '🙈' : '👁️'}</button>
      </div>
    </div>
  )
}

function Header({ view, onSettings, onHome, onLogin }: {
  view: 'login' | 'sync' | 'settings';
  onSettings: () => void;
  onHome: () => void;
  onLogin: () => void;
}) {
  return (
    <div className="header">
      <div className="title">Hermes CRM</div>
      <div className="actions">
        {view === 'settings' && (
          <button className="icon-btn" aria-label="Back" onClick={onHome} title="Back to Sync">←</button>
        )}
        {view === 'sync' && (
          <>
            <button className="icon-btn" aria-label="Re-login" onClick={onLogin} title="Login with Telegram">login</button>
            <button className="icon-btn" aria-label="Settings" onClick={onSettings} title="Settings">⚙️</button>
          </>
        )}
      </div>
    </div>
  )
}

function DevMenu({ currentView, onViewChange, sessionValid, onSessionOverride }: {
  currentView: 'login' | 'sync' | 'settings';
  onViewChange: (view: 'login' | 'sync' | 'settings') => void;
  sessionValid: boolean | null;
  onSessionOverride?: (valid: boolean | null) => void;
}) {
  const isDev = import.meta.env.DEV
  const [devMode, setDevMode] = useState(() => {
    // Initialize from localStorage or default to true
    const stored = localStorage.getItem('DEV_MODE')
    return stored !== null ? stored === 'true' : true
  })
  const [isExpanded, setIsExpanded] = useState(() => {
    // Initialize from localStorage or default to false (collapsed)
    const stored = localStorage.getItem('DEV_MENU_EXPANDED')
    return stored !== null ? stored === 'true' : false
  })

  if (!isDev) return null

  const toggleExpanded = () => {
    const newExpanded = !isExpanded
    setIsExpanded(newExpanded)
    localStorage.setItem('DEV_MENU_EXPANDED', String(newExpanded))
  }

  const toggleDevMode = async () => {
    const newDevMode = !devMode
    setDevMode(newDevMode)
    localStorage.setItem('DEV_MODE', String(newDevMode))

    // Send the new DEV_MODE to the main process
    try {
      await window.api.setDevMode(newDevMode)
    } catch (error) {
      console.warn('Could not update DEV_MODE in main process:', error)
    }
  }

  if (!isExpanded) {
    // Collapsed state - just a small toggle button
    return (
      <div className="dev-menu-collapsed">
        <button
          className="dev-toggle-btn"
          onClick={toggleExpanded}
          title={`Dev Menu - ${currentView} | ${devMode ? 'Mock' : 'Live'} | Session: ${sessionValid === null ? 'Checking' : sessionValid ? 'Valid' : 'Invalid'}`}
        >
          🛠️
        </button>
      </div>
    )
  }

  return (
    <div className="dev-menu">
      <div className="dev-menu-header">
        <div className="dev-menu-title">🛠️ Dev Navigation</div>
        <button
          className="dev-close-btn"
          onClick={toggleExpanded}
          title="Collapse dev menu"
        >
          ×
        </button>
      </div>
      <div className="dev-menu-status">
        Session: {sessionValid === null ? '🔄 Checking' : sessionValid ? '✅ Valid' : '❌ Invalid'}
      </div>
      <div className="dev-menu-status">
        DEV_MODE: {devMode ? '🧪 Mock' : '🌐 Live'}
      </div>
      <div className="dev-menu-buttons">
        <button
          className={`dev-btn ${currentView === 'login' ? 'active' : ''}`}
          onClick={() => onViewChange('login')}
        >
          Login
        </button>
        <button
          className={`dev-btn ${currentView === 'sync' ? 'active' : ''}`}
          onClick={() => onViewChange('sync')}
        >
          Sync
        </button>
        <button
          className={`dev-btn ${currentView === 'settings' ? 'active' : ''}`}
          onClick={() => onViewChange('settings')}
        >
          Settings
        </button>
      </div>
      <div className="dev-menu-section">
        <div className="dev-menu-subtitle">Mode Toggle:</div>
        <button
          className={`dev-btn-toggle ${devMode ? 'mock' : 'live'}`}
          onClick={toggleDevMode}
        >
          {devMode ? '🧪 Switch to Live' : '🌐 Switch to Mock'}
        </button>
      </div>
      <div className="dev-menu-section">
        <div className="dev-menu-subtitle">Debug:</div>
        <button
          className="dev-btn-small"
          onClick={async () => {
            try {
              const debug = await window.api.debugCredentials()
              console.log('🔍 Credential Debug Info:', debug)
              alert(`Credentials Debug:\n\nAPI ID: ${debug.hasApiId ? `✅ (${debug.apiIdLength} chars)` : '❌ Missing'}\nAPI Hash: ${debug.hasApiHash ? `✅ (${debug.apiHashLength} chars)` : '❌ Missing'}\nSession: ${debug.hasSession ? `✅ (${debug.sessionLength} chars)` : '❌ Missing'}\n\nSession Preview: ${debug.sessionPreview}`)
            } catch (e) {
              console.error('Debug failed:', e)
              alert('Debug failed: ' + (e as Error).message)
            }
          }}
        >
          🔍 Debug Creds
        </button>
      </div>
      {onSessionOverride && (
        <div className="dev-menu-section">
          <div className="dev-menu-subtitle">Session Override:</div>
          <div className="dev-menu-buttons">
            <button
              className="dev-btn-small"
              onClick={() => onSessionOverride(null)}
            >
              🔄 Checking
            </button>
            <button
              className="dev-btn-small"
              onClick={() => onSessionOverride(true)}
            >
              ✅ Valid
            </button>
            <button
              className="dev-btn-small"
              onClick={() => onSessionOverride(false)}
            >
              ❌ Invalid
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function App() {
  const [notionToken, setNotionToken] = useState('')
  const [notionDb, setNotionDb] = useState('')
  const [apiId, setApiId] = useState('')
  const [apiHash, setApiHash] = useState('')
  const [session, setSession] = useState('')
  const [tgPrompt, setTgPrompt] = useState<null | 'phone' | 'code' | 'password'>(null)
  const [tgInput, setTgInput] = useState('')
  const [chatSubstr, setChatSubstr] = useState('acme')
  const [logs, setLogs] = useState<string[]>([])
  const [syncing, setSyncing] = useState(false)
  const [view, setView] = useState<'login' | 'sync' | 'settings'>('login')
  const [sessionValid, setSessionValid] = useState<boolean | null>(null) // null = checking
  const [validationMessage, setValidationMessage] = useState('')
  const logsRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const un = window.api.onSyncLog((line) => {
      // If we're on Settings and TG/login emits logs, auto-switch to Sync to display them
      if (view === 'settings' && (line.startsWith('[TG]') || line.startsWith('ERR:') || line.startsWith('[Sync]'))) {
        setView('sync')
      }
      setLogs((prev) => [...prev, line])
    })
      ; (async () => {
        // Load credentials
        const n = await window.api.loadNotion()
        if (n) { setNotionToken(n.token); setNotionDb(n.databaseId) }
        const t = await window.api.loadTelegram()
        if (t) { setApiId(t.apiId); setApiHash(t.apiHash); setSession(t.sessionString) }

        // Check if we have a valid Telegram session
        try {
          const validation = await window.api.validateTelegramSession()
          setSessionValid(validation.valid)
          setValidationMessage(validation.message || validation.reason || '')

          if (validation.valid) {
            setView('sync') // Skip login page if session is valid
          } else {
            setView('login') // Show login page if session is invalid
          }
        } catch (error) {
          setSessionValid(false)
          setValidationMessage('Session validation failed')
          setView('login')
        }
      })()
    return () => { un() }
  }, [])

  // Auto-scroll logs to bottom on new entries
  useEffect(() => {
    const el = logsRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [logs])

  const saveNotionCreds = async () => { await window.api.saveNotion({ token: notionToken, databaseId: notionDb }) }
  const saveTelegramCreds = async () => { await window.api.saveTelegram({ apiId, apiHash, sessionString: session }) }

  // Telegram login funnel
  useEffect(() => {
    const offPrompt = window.api.onTgPrompt((p) => { setTgPrompt(p.field); setTgInput('') })
    const offSession = window.api.onTgSession((s) => {
      setSession(s);
      setTgPrompt(null);
      setTgInput('');
      setSessionValid(true);
      setView('sync'); // Navigate to sync page after successful login
      setLogs((prev) => [...prev, '[TG] Login successful! Session saved.'])
    })
    return () => { offPrompt(); offSession() }
  }, [])

  const startTgLogin = async () => {
    if (!apiId || !apiHash) {
      setLogs((prev) => [...prev, 'ERR: Please set Telegram API ID and API Hash first'])
      return
    }

    await saveTelegramCreds()
    setLogs([]) // Clear logs for fresh login flow
    setLogs((prev) => [...prev, '[TG] Initiating Telegram login...'])
    await window.api.startTelegramLogin()
  }
  const submitTgAnswer = async () => {
    if (!tgPrompt) return
    await window.api.answerTelegramLogin(tgInput)
    setTgInput('')
  }

  const startSync = async () => {
    setLogs([])
    setSyncing(true)
    try {
      await saveNotionCreds()
      await saveTelegramCreds()
      const ok = await window.api.startSync(chatSubstr)
      setLogs((prev) => [...prev, ok ? 'Sync completed.' : 'Sync failed.'])
    } catch (e: any) {
      setLogs((prev) => [...prev, 'Error: ' + String(e?.message ?? e)])
    } finally {
      setSyncing(false)
    }
  }

  const stopSync = async () => {
    const ok = await window.api.stopSync()
    if (ok) setLogs((prev) => [...prev, '[Sync] Cancelled by user'])
    setSyncing(false)
  }

  // Dev helper to override session state for testing
  const handleSessionOverride = (valid: boolean | null) => {
    setSessionValid(valid)
    if (valid === null) {
      setValidationMessage('Checking...')
    } else if (valid) {
      setValidationMessage('Dev Override: Session Valid')
      setView('sync')
    } else {
      setValidationMessage('Dev Override: Session Invalid')
      setView('login')
    }
  }

  const stripAnsi = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '')
  const classify = (s: string) => {
    const t = s.trim()
    if (t.startsWith('ERR:') || /\berror\b/i.test(t)) return 'log-err'
    if (t.includes('[WARN]')) return 'log-warn'
    if (t.includes('[Telegram]')) return 'log-telegram'
    if (t.includes('[Notion]')) return 'log-notion'
    if (t.includes('[Sync]')) return 'log-sync'
    if (t.includes('[INFO]')) return 'log-info'
    if (t.startsWith('+')) return 'log-add'
    if (t.startsWith('=')) return 'log-existing'
    if (t.startsWith('-')) return 'log-candidate'
    return 'log-default'
  }

  const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

  const renderHighlighted = (text: string) => {
    const hit = chatSubstr.trim()
    if (!hit) return text
    const parts = text.split(new RegExp(`(${escapeRegExp(hit)})`, 'ig'))
    return parts.map((p, i) => (
      i % 2 === 1 ? (
        <span key={`hit-${i}`} className="log-hit">{p}</span>
      ) : (
        <span key={`txt-${i}`}>{p}</span>
      )
    ))
  }

  const renderTokens = (raw: string) => {
    const s = stripAnsi(raw)
    const re = /\[(\d{4}-\d{2}-\d{2}T[^\]]+)\]|\[(INFO|WARN|ERROR|DEBUG)\]/g
    const nodes: React.ReactNode[] = []
    let last = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(s))) {
      if (m.index > last) nodes.push(renderHighlighted(s.slice(last, m.index)))
      if (m[1]) {
        nodes.push(<span key={`ts-${m.index}`} className="log-ts">[{m[1]}]</span>)
      } else if (m[2]) {
        const lvl = m[2].toLowerCase()
        nodes.push(
          <span key={`lvl-${m.index}`} className={`log-level log-level-${lvl}`}>[{m[2]}]</span>
        )
      }
      last = re.lastIndex
    }
    if (last < s.length) nodes.push(renderHighlighted(s.slice(last)))
    return nodes
  }

  return (
    <main id="root">
      <DevMenu
        currentView={view}
        onViewChange={setView}
        sessionValid={sessionValid}
        onSessionOverride={handleSessionOverride}
      />
      <Header
        view={view}
        onSettings={() => setView('settings')}
        onHome={() => setView('sync')}
        onLogin={() => setView('login')}
      />

      {sessionValid === null ? (
        <div className="container">
          <section className="card">
            <div className="loading">
              <h2>🔍 Checking Telegram Session...</h2>
              <p>Please wait while we validate your authentication.</p>
            </div>
          </section>
        </div>
      ) : view === 'login' ? (
        <div className="container">
          <section className="card">
            <div className="login-hero">
              <h1>Connect to Telegram</h1>
              <p>To sync your Telegram chats with Notion, you need to authenticate with Telegram first.</p>

              {!sessionValid && validationMessage && (
                <div className="validation-message">
                  <p><strong>Session Status:</strong> {validationMessage}</p>
                </div>
              )}

              <div className="login-form">
                <div className="field">
                  <label>Telegram API ID</label>
                  <input
                    placeholder="Your Telegram API ID"
                    value={apiId}
                    onChange={(e) => setApiId(e.currentTarget.value)}
                  />
                </div>
                <SecretInput
                  label="Telegram API Hash"
                  value={apiHash}
                  onChange={setApiHash}
                  placeholder="Your Telegram API Hash"
                />

                <div className="login-actions">
                  <button
                    className="telegram-login-btn"
                    onClick={startTgLogin}
                    disabled={!apiId || !apiHash}
                  >
                    Login with Telegram
                  </button>
                </div>

                {tgPrompt && (
                  <div className="prompt-section">
                    <div className="field">
                      <label>
                        {tgPrompt === 'phone' ? '📞 Enter your phone number' :
                          tgPrompt === 'code' ? '🔐 Enter verification code' :
                            '🔒 Enter your 2FA password'}
                      </label>
                      <input
                        autoFocus
                        type={tgPrompt === 'password' ? 'password' : 'text'}
                        placeholder={
                          tgPrompt === 'phone' ? '+1234567890' :
                            tgPrompt === 'code' ? '12345' :
                              'Your 2FA password'
                        }
                        value={tgInput}
                        onChange={(e) => setTgInput(e.currentTarget.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') submitTgAnswer() }}
                      />
                      <button onClick={submitTgAnswer} disabled={!tgInput.trim()}>
                        Submit
                      </button>
                    </div>
                  </div>
                )}

                {logs.length > 0 && (
                  <div className="login-logs">
                    <h3>Login Status</h3>
                    <div className="logs" style={{ maxHeight: '200px' }}>
                      {logs.map((l, i) => (
                        <div key={i} className={`log-line ${classify(l)}`}>{renderTokens(l)}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      ) : view === 'settings' ? (
        <div className="container">
          <section className="card">
            <h2>Notion Credentials</h2>
            <SecretInput label="Integration Token" value={notionToken} onChange={setNotionToken} placeholder="Notion token" />
            <SecretInput label="Database ID" value={notionDb} onChange={setNotionDb} placeholder="Notion database ID" />
            <button onClick={saveNotionCreds}>Save Notion</button>
          </section>

          <section className="card">
            <h2>Telegram Status</h2>
            <div className="status-info">
              {sessionValid ? (
                <div className="status-valid">
                  ✅ <strong>Connected:</strong> {validationMessage}
                  <br />
                  <button onClick={() => setView('login')} className="secondary-btn">Re-authenticate</button>
                </div>
              ) : (
                <div className="status-invalid">
                  ❌ <strong>Not Connected:</strong> {validationMessage || 'No valid session'}
                  <br />
                  <button onClick={() => setView('login')} className="primary-btn">Login with Telegram</button>
                </div>
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="container">
          <section className="card">
            <h2>Sync</h2>
            <form className="row" onSubmit={(e) => { e.preventDefault(); if (!syncing && chatSubstr.trim()) startSync() }}>
              <input placeholder="Company name (used to match chat titles, e.g. 'Acme <> Partner')" value={chatSubstr} onChange={(e) => setChatSubstr(e.currentTarget.value)} />
              {syncing ? (
                <>
                  <button onClick={stopSync}>Stop</button>
                  <button type="button" onClick={startSync} disabled>Syncing...</button>
                </>
              ) : (
                <button type="submit" disabled={!chatSubstr.trim()}>Sync ↩︎</button>
              )}
            </form>
            <div className="logs" ref={logsRef}>
              {logs.length === 0 ? (
                <em>No logs yet</em>
              ) : (
                logs.map((l, i) => (
                  <div key={i} className={`log-line ${classify(l)}`}>{renderTokens(l)}</div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default App

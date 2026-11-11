import React, { useEffect, useMemo, useState } from 'react'
import { ShieldCheck, ChevronRight } from 'lucide-react'
import {
  getSavedSession, saveSession, clearSession,
  getInitialTheme, saveTheme, api, titleCase
} from './config/api'
import { NAV } from './config/nav'
import { Login } from './components/Login'
import { Sidebar } from './components/Sidebar'
import { Topbar } from './components/Topbar'
import { Dashboard } from './components/Dashboard'
import { ResearchWorkspace } from './components/ResearchWorkspace'
import { GenericModule } from './components/GenericModule'

export default function App() {
  // 1. Session state with sessionStorage persistence
  const [session, setSession] = useState(getSavedSession)
  const [active, setActive] = useState('dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)

  // 2. Visual theme state (light / dark) per PRD Section 13
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    saveTheme(theme)
  }, [theme])

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  // 3. Unauthorized session handler (401 interceptor)
  function handleUnauthorized() {
    clearSession()
    setSession(null)
    setActive('dashboard')
  }

  useEffect(() => {
    const onUnauth = () => handleUnauthorized()
    window.addEventListener('nextmillion:unauthorized', onUnauth)
    return () => window.removeEventListener('nextmillion:unauthorized', onUnauth)
  }, [])

  const role = String(
    session?.me?.admin?.role ||
    session?.me?.role ||
    session?.me?.staff?.role ||
    session?.me?.user?.role ||
    'unknown'
  ).toLowerCase()

  // Current active navigation object
  const current = useMemo(() => {
    return (
      NAV.find((n) => n.id === active && n.roles.includes(role)) ||
      NAV.find((n) => n.id === 'dashboard' && n.roles.includes(role)) ||
      NAV.find((n) => n.id === 'system')
    )
  }, [active, role])

  async function handleLogout() {
    try {
      if (session?.token) {
        await api('/admin/auth/logout', { token: session.token, method: 'POST' })
      }
    } catch {}
    clearSession()
    setSession(null)
    setActive('dashboard')
  }

  function handleAuthenticated(token, me) {
    const newSession = { token, me }
    saveSession(newSession)
    setSession(newSession)
    const staffRole = String(
      me?.admin?.role || me?.role || me?.staff?.role || me?.user?.role || 'unknown'
    ).toLowerCase()
    const firstAllowed = NAV.find((n) => n.roles.includes(staffRole))?.id || 'system'
    setActive(firstAllowed)
  }

  if (!session) {
    return (
      <Login
        onAuthenticated={handleAuthenticated}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    )
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <Sidebar
        active={current.id}
        role={role}
        onNavigate={setActive}
        onLogout={handleLogout}
        open={mobileOpen}
        setOpen={setMobileOpen}
      />

      <main className="main-area">
        <Topbar
          currentLabel={current.label}
          role={role}
          onMenuClick={() => setMobileOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <div className="content-wrap">
          <div className="welcome-strip">
            <span>
              <ShieldCheck size={15} /> Staff Intelligence Workspace
            </span>
            <span>Independent. Evidence-led. Accountable.</span>
          </div>

          {current.mode === 'dashboard' ? (
            <Dashboard token={session.token} />
          ) : current.mode === 'research' ? (
            <ResearchWorkspace token={session.token} role={role} />
          ) : (
            <GenericModule
              key={`${current.id}-${active}`}
              item={current}
              token={session.token}
              role={role}
              onUnauthorized={handleUnauthorized}
            />
          )}

          <footer className="app-footer">
            <span>© {new Date().getFullYear()} NextMillion Realty</span>
            <span>We look beyond the sales pitch.</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

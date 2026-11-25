import React, { useState } from 'react'
import { AlertCircle, ChevronRight, LockKeyhole } from 'lucide-react'
import { Brand } from './Brand'
import { ThemeToggle } from './ThemeToggle'
import { api } from '../config/api'

export function Login({ onAuthenticated, theme, onToggleTheme }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submitLogin(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const data = await api('/admin/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password }
      })
      const token = data?.token || data?.admin_session_token || data?.access_token
      if (!token) {
        throw new Error('Sign-in response did not include an admin session token.')
      }
      const me = await api('/admin/auth/me', { token })
      onAuthenticated(token, me)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login-screen">
      <div className="login-left">
        <Brand />
        <div className="login-copy">
          <span className="eyebrow">INDEPENDENT REAL ESTATE INTELLIGENCE</span>
          <h1>
            Look closer.
            <br />
            <em>Lead smarter.</em>
          </h1>
          <p>
            One unified workspace for research, report operations and publishing — built strictly around verifiable evidence and accountability.
          </p>
          <div className="login-proof">
            <span className="proof-dot" /> Secure staff authentication
          </div>
        </div>
        <div className="login-foot">WE LOOK BEYOND THE SALES PITCH.</div>
      </div>

      <div className="login-right">
        <div className="login-theme-bar">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
        <form className="login-card" onSubmit={submitLogin}>
          <div className="eyebrow">STAFF PORTAL</div>
          <h2>Welcome back</h2>
          <p className="muted">Sign in with your NextMillion staff credentials.</p>

          <label htmlFor="login-email">Work email</label>
          <input
            id="login-email"
            required
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@nextmillion.test"
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />

          {error && (
            <div className="alert error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <button className="btn primary full" disabled={busy}>
            {busy ? 'Please wait…' : 'Sign in'}
            <ChevronRight size={16} />
          </button>

          <div className="login-security">
            <LockKeyhole size={14} /> Protected by role-based access
          </div>
        </form>
      </div>
    </main>
  )
}

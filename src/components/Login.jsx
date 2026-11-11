import React, { useState } from 'react'
import { AlertCircle, CheckCircle2, ChevronRight, LockKeyhole } from 'lucide-react'
import { Brand } from './Brand'
import { ThemeToggle } from './ThemeToggle'
import { api } from '../config/api'

export function Login({ onAuthenticated, theme, onToggleTheme }) {
  const [step, setStep] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [challenge, setChallenge] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submitLogin(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const data = await api('/admin/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password }
      })
      const id = data?.challenge_id || data?.challenge?.id
      if (!id) {
        throw new Error('Login response did not return a challenge_id. Please verify the backend API.')
      }
      setChallenge(id)
      setStep('2fa')
      setMessage('Verification code dispatched. Check your configured email or WhatsApp channel.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function submit2fa(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const trimmedCode = code.trim()
      const data = await api('/admin/auth/2fa', {
        method: 'POST',
        body: { challenge_id: challenge, code: trimmedCode }
      })
      const token = data?.token || data?.admin_session_token || data?.access_token
      if (!token) {
        throw new Error('2FA verification did not return an admin bearer token.')
      }
      const me = await api('/admin/auth/me', { token })
      onAuthenticated(token, me)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function handleCodeChange(e) {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6)
    setCode(val)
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
            <span className="proof-line" /> Two-factor verification
          </div>
        </div>
        <div className="login-foot">WE LOOK BEYOND THE SALES PITCH.</div>
      </div>

      <div className="login-right">
        <div className="login-theme-bar">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
        <form className="login-card" onSubmit={step === 'login' ? submitLogin : submit2fa}>
          <div className="eyebrow">STAFF PORTAL</div>
          <h2>{step === 'login' ? 'Welcome back' : 'Verify it’s you'}</h2>
          <p className="muted">
            {step === 'login'
              ? 'Sign in with your NextMillion staff credentials.'
              : 'Enter the 6-digit verification code sent to your channel.'}
          </p>

          {step === 'login' ? (
            <>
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
            </>
          ) : (
            <>
              <label htmlFor="login-code">6-Digit Verification Code</label>
              <input
                id="login-code"
                required
                autoFocus
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength="6"
                value={code}
                onChange={handleCodeChange}
                placeholder="000000"
                className="otp-input"
              />
              <div className="challenge-note">
                Challenge ID: <code>{challenge}</code>
              </div>
            </>
          )}

          {error && (
            <div className="alert error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="alert success">
              <CheckCircle2 size={16} />
              <span>{message}</span>
            </div>
          )}

          <button className="btn primary full" disabled={busy}>
            {busy ? 'Please wait…' : step === 'login' ? 'Continue to verification' : 'Verify & sign in'}
            <ChevronRight size={16} />
          </button>

          {step === '2fa' && (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setStep('login')
                setCode('')
                setError('')
              }}
            >
              Back to sign in
            </button>
          )}

          <div className="login-security">
            <LockKeyhole size={14} /> Protected by role-based access & two-factor authentication
          </div>
        </form>
      </div>
    </main>
  )
}


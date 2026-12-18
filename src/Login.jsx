import { useState } from 'react'
import './Login.css'

// Place the gate photo at public/gate.jpg to show it here
const gateImg = '/gate.jpg'

function Login({ onSignIn }) {
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoginSuccessful, setIsLoginSuccessful] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await onSignIn?.({ email, password })
      setIsLoginSuccessful(true)
    } catch (signInError) {
      setError(signInError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-panel">
        <div className="login-brand">
          <div className="login-logo-badge">CHSS</div>
          <span className="login-brand-name">CHSS</span>
        </div>

        <form
          className="login-form"
          onSubmit={handleSubmit}
        >
          <p className="login-eyebrow">SECURE-GATE ACCESS</p>
          <h1 className="login-title">Welcome back</h1>
          <p className="login-subtitle">
            Sign in to manage visitors, gate passes and society records.
          </p>

          <label className="login-label" htmlFor="member-id">
            Email or username
          </label>
          <div className="login-input-wrap">
            <svg className="login-input-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.4 0-8 2.24-8 5v1h16v-1c0-2.76-3.6-5-8-5Z" />
            </svg>
            <input
              id="member-id"
              name="member-id"
              type="text"
              className="login-input"
              placeholder="e.g. name@example.com"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <label className="login-label" htmlFor="password">
            Password
          </label>
          <div className="login-input-wrap">
            <svg className="login-input-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 10V8a6 6 0 1 1 12 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1Zm2 0h8V8a4 4 0 1 0-8 0v2Z" />
            </svg>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              className="login-input"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="login-toggle-password"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {error && <p className="login-error" role="alert">{error}</p>}

          <div className="login-row">
            <label className="login-checkbox">
              <input type="checkbox" name="remember" defaultChecked />
              Keep me signed in
            </label>
            <a className="login-link" href="#forgot">
              Forgot password?
            </a>
          </div>

          <button type="submit" className="login-submit" disabled={isSubmitting}>
            {isSubmitting ? 'Checking credentials...' : 'Sign in to portal'}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M13 5l7 7-7 7M5 12h14" />
            </svg>
          </button>

          <p className="login-footnote">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Z" />
            </svg>
            Protected society access
          </p>
        </form>

        <p className="login-powered-by">Powered by Fastym Technologies</p>
      </div>

      <div
        className="login-showcase"
        style={{ '--gate-image': `url(${gateImg})` }}
      >
        <div className="login-showcase-header">
          <span className="showcase-tag-strong">CHSS</span>
          <span className="showcase-tag-sep">/</span>
          <span className="showcase-tag">
            CO-OPERATIVE HOUSING SECURE-GATE SYSTEM
          </span>
        </div>

        <div className="login-showcase-body">
          <span className="showcase-live-badge">
            <i className="showcase-live-dot" />
            System online · All gates monitored
          </span>
          <p className="showcase-label">LIVE GATE CONTROL</p>
          <h2 className="showcase-heading">
            Every visitor.
            <br />
            <span className="showcase-heading-accent">Every entry, verified.</span>
          </h2>
          <p className="showcase-copy">
            One secure workspace for residents, guards and committee members
            to manage gate access with confidence.
          </p>
          <ul className="showcase-chips">
            <li>Visitor register</li>
            <li>ID cards</li>
            <li>Complaints</li>
            <li>Maintenance receipts</li>
          </ul>
        </div>

        <div className="login-showcase-stats">
          <div className="stat">
            <span className="stat-value">1,240</span>
            <span className="stat-label">Registered members</span>
          </div>
          <div className="stat">
            <span className="stat-value">03</span>
            <span className="stat-label">Active gates</span>
          </div>
          <div className="stat">
            <span className="stat-value">99.8%</span>
            <span className="stat-label">Uptime</span>
          </div>
        </div>
      </div>

        {isLoginSuccessful && (
          <div className="login-success-backdrop" role="presentation">
            <section
              className="login-success-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="login-success-title"
            >
              <div className="login-success-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              </div>
              <h2 id="login-success-title">Login successful</h2>
              <p>Welcome back, redirecting to your workspace...</p>
            </section>
          </div>
        )}
    </div>
  )
}

export default Login

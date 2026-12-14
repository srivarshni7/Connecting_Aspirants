import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Shield, Briefcase, User, Eye, EyeOff, ArrowLeft, Mail, AlertCircle } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import './LoginPage.css'

const ROLE_CONFIG = {
  admin: {
    label:      'Admin',
    icon:       Shield,
    heading:    'Welcome back',
    subheading: 'Sign in to your admin account',
    redirect:   '/admin/dashboard',
  },
  employee: {
    label:      'Employee',
    icon:       Briefcase,
    heading:    'Welcome back',
    subheading: 'Sign in to access your tasks and projects',
    redirect:   '/employee/dashboard',
  },
  client: {
    label:      'Client',
    icon:       User,
    heading:    'Welcome back',
    subheading: 'Sign in to your project portal',
    redirect:   '/client/dashboard',
  },
}

export function LoginPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { login, user, loading } = useAuth()

  const initialRole = searchParams.get('role') || 'admin'
  const [role,       setRole]       = useState(initialRole)
  const [email,      setEmail]      = useState('')
  const [password,   setPassword]   = useState('')
  const [showPass,   setShowPass]   = useState(false)
  const [err,        setErr]        = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      navigate(ROLE_CONFIG[user.role]?.redirect ?? '/', { replace: true })
    }
  }, [user, loading, navigate])

  async function handleSubmit(e) {
    e.preventDefault()
    setErr('')
    if (!email.trim() || !password) {
      setErr('Email and password are required.')
      return
    }
    setSubmitting(true)
    try {
      const userData = await login(email.trim(), password, role)
      navigate(ROLE_CONFIG[userData.role]?.redirect ?? '/', { replace: true })
    } catch (error) {
      setErr(
        error.response?.data?.message ||
        error.displayMessage ||
        'Invalid email or password. Please check your credentials and selected role.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const cfg = ROLE_CONFIG[role]

  return (
    <div className="login-page">
      {/* White card */}
      <div className="login-card">
        {/* Branding */}
        <div className="login-brand">
          <div className="login-brand-logo">CA</div>
          <div>
            <div className="login-brand-name">Connecting Aspirants</div>
            <div className="login-brand-sub">IT Services &amp; Consulting</div>
          </div>
        </div>

        {/* Role tabs */}
        <div className="login-role-tabs">
          {Object.entries(ROLE_CONFIG).map(([key, c]) => {
            const Icon = c.icon
            return (
              <button
                key={key}
                type="button"
                className={`login-role-tab ${role === key ? 'active' : ''}`}
                onClick={() => { setRole(key); setErr('') }}
              >
                <Icon size={13} />
                <span>{c.label}</span>
              </button>
            )
          })}
        </div>

        <h2 className="login-heading">{cfg.heading}</h2>
        <p className="login-subheading">{cfg.subheading}</p>

        {/* Error */}
        {err && (
          <div className="alert alert-error login-error-alert" role="alert">
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{err}</span>
          </div>
        )}

        {/* Form */}
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email Address</label>
            <div className="search-input-wrap">
              <Mail size={15} className="search-icon" />
              <input
                id="login-email"
                type="email"
                className="form-input"
                placeholder="you@connectingaspirants.com"
                value={email}
                onChange={e => { setEmail(e.target.value); setErr('') }}
                required
                autoComplete="username email"
                disabled={submitting}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="login-password"
                type={showPass ? 'text' : 'password'}
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={e => { setPassword(e.target.value); setErr('') }}
                required
                autoComplete="current-password"
                style={{ paddingRight: '44px' }}
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPass(s => !s)}
                style={{
                  position: 'absolute', right: '12px', top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-disabled)', background: 'none',
                  border: 'none', cursor: 'pointer', display: 'flex', padding: 0,
                }}
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary login-submit"
            disabled={submitting}
          >
            {submitting ? (
              <><div className="spinner spinner-sm" />&nbsp;Signing in…</>
            ) : (
              `Sign in as ${cfg.label}`
            )}
          </button>
        </form>
      </div>

      <Link to="/" className="login-back">
        <ArrowLeft size={14} /> Back to website
      </Link>
    </div>
  )
}

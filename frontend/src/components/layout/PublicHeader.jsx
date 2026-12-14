import React, { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, Menu, X, User, Briefcase, Shield } from 'lucide-react'
import './PublicHeader.css'

export function PublicHeader() {
  const [loginOpen,  setLoginOpen]  = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const dropdownRef = useRef(null)
  const navigate    = useNavigate()

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setLoginOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close mobile menu on route change
  useEffect(() => { setMobileOpen(false) }, [navigate])

  function handleLoginOption(role) {
    setLoginOpen(false)
    setMobileOpen(false)
    navigate(`/login?role=${role}`)
  }

  const navLinks = [
    { label: 'Services', href: '#services' },
    { label: 'About',    href: '#achievements' },
    { label: 'FAQ',      href: '#faq' },
    { label: 'Contact',  href: '#footer' },
  ]

  return (
    <header className="pub-header">
      <div className="container pub-header-inner">
        {/* Brand */}
        <Link to="/" className="pub-brand">
          <div className="pub-logo">CA</div>
          <div className="pub-brand-text">
            <span className="pub-brand-name">Connecting</span>
            <span className="pub-brand-sub">Aspirants</span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="pub-nav">
          {navLinks.map(l => (
            <a key={l.label} href={l.href} className="pub-nav-link">{l.label}</a>
          ))}
        </nav>

        {/* Login dropdown */}
        <div className="pub-login-wrap" ref={dropdownRef}>
          <button
            className="btn btn-outline pub-login-btn"
            onClick={() => setLoginOpen(o => !o)}
            aria-haspopup="true"
            aria-expanded={loginOpen}
          >
            Login
            <ChevronDown size={16} className={loginOpen ? 'rotated' : ''} />
          </button>

          {loginOpen && (
            <div className="pub-login-dropdown animate-fadeInDown">
              <button
                className="pub-login-option"
                onClick={() => handleLoginOption('admin')}
              >
                <Shield size={18} />
                <div>
                  <div className="pub-login-option-label">Admin Login</div>
                  <div className="pub-login-option-hint">CEO &amp; HR Access</div>
                </div>
              </button>
              <button
                className="pub-login-option"
                onClick={() => handleLoginOption('employee')}
              >
                <Briefcase size={18} />
                <div>
                  <div className="pub-login-option-label">Employee Login</div>
                  <div className="pub-login-option-hint">Staff Access</div>
                </div>
              </button>
              <button
                className="pub-login-option"
                onClick={() => handleLoginOption('client')}
              >
                <User size={18} />
                <div>
                  <div className="pub-login-option-label">Client Login</div>
                  <div className="pub-login-option-hint">Project Portal</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="pub-hamburger"
          onClick={() => setMobileOpen(o => !o)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="pub-mobile-menu animate-fadeInDown">
          {navLinks.map(l => (
            <a
              key={l.label}
              href={l.href}
              className="pub-mobile-link"
              onClick={() => setMobileOpen(false)}
            >
              {l.label}
            </a>
          ))}
          <div className="pub-mobile-divider" />
          <button className="pub-mobile-login-option" onClick={() => handleLoginOption('admin')}>
            <Shield size={16} /> Admin Login
          </button>
          <button className="pub-mobile-login-option" onClick={() => handleLoginOption('employee')}>
            <Briefcase size={16} /> Employee Login
          </button>
          <button className="pub-mobile-login-option" onClick={() => handleLoginOption('client')}>
            <User size={16} /> Client Login
          </button>
        </div>
      )}
    </header>
  )
}

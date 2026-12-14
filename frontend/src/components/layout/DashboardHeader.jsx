import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, Bell, User, Settings, LogOut, ChevronDown, X } from 'lucide-react'
import { useAuth }   from '../../hooks/useAuth'
import { initials }  from '../../utils/formatters'
import { formatRelativeTime } from '../../utils/formatters'
import api from '../../services/api'
import './DashboardHeader.css'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

export function DashboardHeader({ onMenuClick }) {
  const { user, logout } = useAuth()
  const navigate         = useNavigate()
  const [profileOpen,  setProfileOpen]  = useState(false)
  const [notifOpen,    setNotifOpen]    = useState(false)
  const [notifs,       setNotifs]       = useState([])
  const [unreadCount,  setUnreadCount]  = useState(0)
  const [logoFailed,   setLogoFailed]   = useState(false)
  const profileRef = useRef(null)
  const notifRef   = useRef(null)

  // Load notifications
  const loadNotifs = useCallback(() => {
    if (!user) return
    api.get('/notifications', { params: { per_page: 10 } })
      .then(res => {
        const data = res.data?.data
        if (data) {
          setNotifs(data.items ?? [])
          const unread = (data.items ?? []).filter(n => !n.is_read).length
          setUnreadCount(unread)
        }
      })
      .catch(() => {})
  }, [user])

  useEffect(() => {
    loadNotifs()
    const interval = setInterval(loadNotifs, 30000)
    return () => clearInterval(interval)
  }, [loadNotifs])

  // Close on outside click
  useEffect(() => {
    function h(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  async function markRead(notifId) {
    try {
      await api.patch(`/notifications/${notifId}/read`)
      setNotifs(ns => ns.map(n => n.id === notifId ? { ...n, is_read: true } : n))
      setUnreadCount(c => Math.max(0, c - 1))
    } catch {}
  }

  async function markAllRead() {
    try {
      await api.post('/notifications/read-all')
      setNotifs(ns => ns.map(n => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch {}
  }

  const rolePrefix = user?.role ?? 'admin'

  return (
    <header className="dash-header">
      <button className="dash-header-menu" onClick={onMenuClick} aria-label="Open sidebar">
        <Menu size={20} />
      </button>

      <div className="dash-header-title" />

      <div className="dash-header-right">
        {/* Notifications */}
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button
            className="dash-icon-btn"
            aria-label="Notifications"
            onClick={() => { setNotifOpen(o => !o); if (!notifOpen) loadNotifs() }}
            style={{ position: 'relative' }}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: 2, right: 2,
                width: 16, height: 16, borderRadius: '50%',
                background: 'var(--color-error)', color: '#fff',
                fontSize: 10, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="dash-profile-dropdown animate-fadeInDown" style={{ width: 320 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-2) var(--space-1)' }}>
                <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button className="btn btn-ghost btn-sm" style={{ fontSize: 11 }} onClick={markAllRead}>
                    Mark all read
                  </button>
                )}
              </div>
              <div className="divider" style={{ margin: '4px 0' }} />
              {notifs.length === 0 ? (
                <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>
                  No notifications
                </div>
              ) : notifs.map(n => (
                <div
                  key={n.id}
                  onClick={() => { if (!n.is_read) markRead(n.id) }}
                  style={{
                    padding: 'var(--space-3)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: n.is_read ? 'default' : 'pointer',
                    background: n.is_read ? 'transparent' : 'var(--color-primary-glow)',
                    marginBottom: 2,
                  }}
                >
                  <div style={{ fontSize: 'var(--text-sm)', fontWeight: n.is_read ? 400 : 600, color: 'var(--color-text-primary)', marginBottom: 2 }}>
                    {n.title}
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                    {n.message}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--color-text-disabled)', marginTop: 2 }}>
                    {formatRelativeTime(n.created_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="dash-profile-wrap" ref={profileRef}>
          <button
            className="dash-profile-btn"
            onClick={() => setProfileOpen(o => !o)}
            aria-haspopup="true"
            aria-expanded={profileOpen}
          >
            <div className="dash-avatar">
              {initials(user?.name ?? user?.email ?? '?')}
            </div>
            <div className="dash-profile-info">
              <span className="dash-profile-name">{user?.name ?? 'User'}</span>
              <span className="dash-profile-role">{user?.role}</span>
            </div>
            <ChevronDown size={14} />
          </button>

          {profileOpen && (
            <div className="dash-profile-dropdown animate-fadeInDown">
              <div className="dash-dropdown-user">
                <div className="dash-avatar dash-avatar-lg">
                  {initials(user?.name ?? user?.email ?? '?')}
                </div>
                <div>
                  <div className="dash-dropdown-name">{user?.name ?? 'User'}</div>
                  <div className="dash-dropdown-email">{user?.email}</div>
                </div>
              </div>
              <div className="divider" style={{ margin: 'var(--space-2) 0' }} />
              <Link
                to={`/${rolePrefix}/profile`}
                className="dash-dropdown-item"
                onClick={() => setProfileOpen(false)}
              >
                <User size={16} /> Profile &amp; Password
              </Link>
              {rolePrefix === 'admin' && (
                <Link
                  to="/admin/settings"
                  className="dash-dropdown-item"
                  onClick={() => setProfileOpen(false)}
                >
                  <Settings size={16} /> Settings
                </Link>
              )}
              <div className="divider" style={{ margin: 'var(--space-2) 0' }} />
              <button className="dash-dropdown-item dash-dropdown-item--danger" onClick={handleLogout}>
                <LogOut size={16} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

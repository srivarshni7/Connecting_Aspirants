import React from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  LayoutDashboard, FileText, FileCheck, FolderOpen, Receipt, Users,
  UserCog, Calendar, BarChart2, Settings, LogOut, X,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import './Sidebar.css'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

const NAV = [
  { label: 'Main', items: [
    { to: '/admin/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  ]},
  { label: 'Work', items: [
    { to: '/admin/requests',    icon: FileText,  label: 'Project Requests' },
    { to: '/admin/quotations',  icon: FileCheck, label: 'Quotations' },
    { to: '/admin/projects',    icon: FolderOpen,label: 'Projects' },
    { to: '/admin/invoices',    icon: Receipt,   label: 'Invoices' },
  ]},
  { label: 'People', items: [
    { to: '/admin/clients',     icon: Users,     label: 'Clients' },
    { to: '/admin/employees',   icon: UserCog,   label: 'Employees' },
    { to: '/admin/attendance',  icon: Calendar,  label: 'Attendance' },
  ]},
  { label: 'Reports', items: [
    { to: '/admin/production',  icon: BarChart2, label: 'Production Report' },
  ]},
  { label: 'System', items: [
    { to: '/admin/settings',    icon: Settings,  label: 'Settings' },
  ]},
]

export function AdminSidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth()

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      {/* Brand */}
      <Link to="/" className="sidebar-brand" onClick={onClose}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <img
            src={`${API_BASE}/settings/logo`}
            alt="CA"
            style={{ height: 36, width: 'auto', objectFit: 'contain' }}
            onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex' }}
          />
          <div className="sidebar-logo" style={{ display: 'none' }}>CA</div>
        </div>
        <div>
          <div className="sidebar-brand-text">Connecting</div>
          <div className="sidebar-brand-sub">Aspirants · Admin</div>
        </div>
      </Link>

      {/* Nav */}
      <nav className="sidebar-nav">
        {NAV.map(section => (
          <React.Fragment key={section.label}>
            <div className="sidebar-section-label">{section.label}</div>
            {section.items.map(item => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                  onClick={onClose}
                >
                  <Icon size={18} className="sidebar-link-icon" />
                  {item.label}
                </NavLink>
              )
            })}
          </React.Fragment>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button
          className="sidebar-link"
          style={{ width: '100%', border: 'none', background: 'none', cursor: 'pointer' }}
          onClick={logout}
        >
          <LogOut size={18} className="sidebar-link-icon" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}

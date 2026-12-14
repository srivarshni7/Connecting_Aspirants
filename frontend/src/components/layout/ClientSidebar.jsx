import React from 'react'
import { NavLink, Link } from 'react-router-dom'
import { LayoutDashboard, FolderOpen, FileCheck, Receipt, LogOut } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import './Sidebar.css'

const NAV = [
  { to: '/client/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/client/projects',    icon: FolderOpen,      label: 'My Projects' },
  { to: '/client/quotations',  icon: FileCheck,       label: 'Quotations' },
  { to: '/client/invoices',    icon: Receipt,         label: 'Invoices' },
]

export function ClientSidebar({ isOpen, onClose }) {
  const { logout } = useAuth()
  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <Link to="/" className="sidebar-brand" onClick={onClose}>
        <div className="sidebar-logo">CA</div>
        <div>
          <div className="sidebar-brand-text">Connecting</div>
          <div className="sidebar-brand-sub">Aspirants · Client</div>
        </div>
      </Link>
      <nav className="sidebar-nav">
        {NAV.map(item => {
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
      </nav>
      <div className="sidebar-footer">
        <button className="sidebar-link" style={{ width: '100%', border: 'none', background: 'none', cursor: 'pointer' }} onClick={logout}>
          <LogOut size={18} className="sidebar-link-icon" /> Sign Out
        </button>
      </div>
    </aside>
  )
}

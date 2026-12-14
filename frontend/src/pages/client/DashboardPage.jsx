import React, { useEffect, useState } from 'react'
import { FolderOpen, FileCheck, Receipt } from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import { StatusBadge } from '../../components/common/StatusBadge'
import { formatDate, formatCurrency, truncate } from '../../utils/formatters'
import { Link } from 'react-router-dom'

export function ClientDashboard() {
  const { user } = useAuth()
  const [projects,   setProjects]   = useState([])
  const [quotations, setQuotations] = useState([])
  const [invoices,   setInvoices]   = useState([])
  const [loading,    setLoading]    = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/projects/my'),
      api.get('/quotations/my'),
      api.get('/invoices/my'),
    ]).then(([pR, qR, iR]) => {
      setProjects(pR.data.data   ?? [])
      setQuotations(qR.data.data ?? [])
      setInvoices(iR.data.data   ?? [])
    }).catch(() => {})
    .finally(() => setLoading(false))
  }, [])

  const unpaidInvoices = invoices.filter(i => i.payment_status !== 'paid')

  if (loading) return (
    <div style={{ textAlign: 'center', padding: 'var(--space-16)' }}>
      <div className="spinner spinner-lg" />
    </div>
  )

  const statCards = [
    {
      label: 'Active Projects',
      value: projects.filter(p => p.status === 'in_progress').length,
      iconBg: '#EDE9FE', iconColor: '#7C3AED', icon: FolderOpen,
    },
    {
      label: 'Quotations',
      value: quotations.length,
      iconBg: '#DCFCE7', iconColor: '#15803D', icon: FileCheck,
    },
    {
      label: 'Pending Invoices',
      value: unpaidInvoices.length,
      iconBg: '#FEF3C7', iconColor: '#D97706', icon: Receipt,
    },
  ]

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Hello, {user?.name?.split(' ')[0] ?? 'Client'}!</h1>
          <p className="page-subtitle">Here's an overview of your projects and account</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid-3" style={{ marginBottom: 'var(--space-6)' }}>
        {statCards.map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="stat-card">
              <div className="stat-icon" style={{ background: card.iconBg, color: card.iconColor }}>
                <Icon size={20} />
              </div>
              <div className="stat-card-body">
                <div className="stat-value">{card.value}</div>
                <div className="stat-label">{card.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid-2">
        {/* Projects */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">My Projects</h3>
            <Link to="/client/projects" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          {projects.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <p className="empty-state-title">No projects yet</p>
              <p className="empty-state-desc">Projects start after a quotation is accepted.</p>
            </div>
          ) : projects.slice(0, 3).map(p => (
            <div key={p.id} style={{ padding: 'var(--space-3) 0', borderBottom: '1px solid var(--color-border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                <div style={{
                  fontWeight: 600,
                  fontSize: 'var(--text-sm)',
                  color: 'var(--color-text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '65%',
                }}>
                  {truncate(p.project_title, 36)}
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${p.progress_percentage}%` }} />
              </div>
              <div style={{ fontSize: 11, color: 'var(--color-text-disabled)', marginTop: 4 }}>
                {p.progress_percentage}% · Due {formatDate(p.expected_completion)}
              </div>
            </div>
          ))}
        </div>

        {/* Recent invoices */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Invoices</h3>
            <Link to="/client/invoices" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          {invoices.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <p className="empty-state-title">No invoices yet</p>
            </div>
          ) : invoices.slice(0, 4).map(inv => (
            <div key={inv.id} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: 'var(--space-3) 0', borderBottom: '1px solid var(--color-border-subtle)',
            }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
                  {inv.invoice_number}
                </div>
                <div style={{ fontSize: 11, color: 'var(--color-text-disabled)', marginTop: 1 }}>
                  Due: {formatDate(inv.due_date)}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)' }}>
                  {formatCurrency(inv.total_amount)}
                </div>
                <StatusBadge status={inv.payment_status} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

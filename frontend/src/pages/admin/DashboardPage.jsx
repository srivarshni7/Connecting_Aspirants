import React, { useEffect, useState } from 'react'
import {
  FileText, FileCheck, FolderOpen, Receipt, Users, UserCog,
  TrendingUp, Clock, CheckCircle, AlertCircle,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import api from '../../services/api'
import { formatCurrency } from '../../utils/formatters'

/* Stat card definitions — pastel palette */
const STAT_CARDS = [
  {
    key: 'requests.total',
    label: 'Total Requests',
    icon: FileText,
    iconBg: '#EDE9FE',
    iconColor: '#6D28D9',
  },
  {
    key: 'requests.new',
    label: 'New Requests',
    icon: Clock,
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
  },
  {
    key: 'quotations.sent',
    label: 'Quotations Sent',
    icon: FileCheck,
    iconBg: '#DBEAFE',
    iconColor: '#1E40AF',
  },
  {
    key: 'quotations.accepted',
    label: 'Accepted',
    icon: CheckCircle,
    iconBg: '#DCFCE7',
    iconColor: '#15803D',
  },
  {
    key: 'projects.total',
    label: 'Total Projects',
    icon: FolderOpen,
    iconBg: '#EDE9FE',
    iconColor: '#7C3AED',
  },
  {
    key: 'projects.in_progress',
    label: 'In Progress',
    icon: TrendingUp,
    iconBg: '#FFEDD5',
    iconColor: '#C2410C',
  },
  {
    key: 'projects.completed',
    label: 'Completed',
    icon: CheckCircle,
    iconBg: '#DCFCE7',
    iconColor: '#15803D',
  },
  {
    key: 'invoices.overdue',
    label: 'Overdue Invoices',
    icon: AlertCircle,
    iconBg: '#FEE2E2',
    iconColor: '#DC2626',
  },
  {
    key: 'people.total_clients',
    label: 'Total Clients',
    icon: Users,
    iconBg: '#CCFBF1',
    iconColor: '#0F766E',
  },
  {
    key: 'people.active_employees',
    label: 'Employees',
    icon: UserCog,
    iconBg: '#FCE7F3',
    iconColor: '#9D174D',
  },
]

function getNestedValue(obj, path) {
  return path.split('.').reduce((acc, key) => acc?.[key], obj)
}

const PIE_COLORS = ['#CBD5E1', '#7C3AED', '#F59E0B', '#16A34A']

export function AdminDashboard() {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(res => setStats(res.data.data))
      .catch(err => setError(err.displayMessage || 'Failed to load dashboard data'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
      <div className="spinner spinner-lg" />
    </div>
  )

  if (error) return (
    <div className="alert alert-error">{error}</div>
  )

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Live overview of all business operations</p>
        </div>
      </div>

      {/* Stat cards — pastel */}
      <div className="grid-4 stagger-children" style={{ marginBottom: 'var(--space-6)' }}>
        {STAT_CARDS.map(card => {
          const Icon = card.icon
          const value = getNestedValue(stats, card.key) ?? 0
          return (
            <div key={card.key} className="stat-card animate-fadeInUp">
              <div
                className="stat-icon"
                style={{ background: card.iconBg, color: card.iconColor }}
              >
                <Icon size={20} />
              </div>
              <div className="stat-card-body">
                <div className="stat-value">{value}</div>
                <div className="stat-label">{card.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: 'var(--space-6)' }}>
        {/* Monthly bar chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Monthly Projects (Last 6 Months)</h3>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={stats?.charts?.monthly_projects ?? []}
              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="month"
                tick={{ fill: '#64748B', fontSize: 11 }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#64748B', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #E2E8F0',
                  borderRadius: 8,
                  color: '#0F172A',
                  fontSize: 12,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                }}
                cursor={{ fill: '#F1F5F9' }}
              />
              <Bar dataKey="projects" fill="#7C3AED" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Project status pie */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Project Status Distribution</h3>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={stats?.charts?.project_status ?? []}
                dataKey="count"
                nameKey="status"
                cx="50%" cy="50%"
                outerRadius={85}
                label={({ status, percent }) =>
                  percent > 0.05 ? `${(percent * 100).toFixed(0)}%` : ''
                }
                labelLine={false}
              >
                {(stats?.charts?.project_status ?? []).map((entry, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #E2E8F0',
                  borderRadius: 8,
                  color: '#0F172A',
                  fontSize: 12,
                }}
              />
              <Legend
                formatter={(v) => <span style={{ color: '#64748B', fontSize: 12 }}>{v}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary rows */}
      <div className="grid-3">
        <SummaryCard title="Quotations" items={[
          { label: 'Draft',    value: stats?.quotations?.draft    ?? 0, color: '#64748B' },
          { label: 'Sent',     value: stats?.quotations?.sent     ?? 0, color: '#7C3AED' },
          { label: 'Accepted', value: stats?.quotations?.accepted ?? 0, color: '#16A34A' },
          { label: 'Rejected', value: stats?.quotations?.rejected ?? 0, color: '#DC2626' },
        ]} />
        <SummaryCard title="Project Requests" items={[
          { label: 'New',          value: stats?.requests?.new          ?? 0, color: '#7C3AED' },
          { label: 'Under Review', value: stats?.requests?.under_review ?? 0, color: '#D97706' },
          { label: 'Approved',     value: stats?.requests?.approved     ?? 0, color: '#16A34A' },
          { label: 'Rejected',     value: stats?.requests?.rejected     ?? 0, color: '#DC2626' },
        ]} />
        <SummaryCard title="Invoices" items={[
          { label: 'Unpaid',  value: stats?.invoices?.unpaid  ?? 0, color: '#DC2626' },
          { label: 'Paid',    value: stats?.invoices?.paid    ?? 0, color: '#16A34A' },
          { label: 'Overdue', value: stats?.invoices?.overdue ?? 0, color: '#D97706' },
        ]} />
      </div>
    </div>
  )
}

function SummaryCard({ title, items }) {
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">{title}</h3>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {items.map(item => (
          <div
            key={item.label}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
              {item.label}
            </span>
            <span style={{ fontSize: 'var(--text-xl)', fontWeight: 700, fontFamily: 'var(--font-display)', color: item.color }}>
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

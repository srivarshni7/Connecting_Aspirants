import React, { useEffect, useState } from 'react'
import { FolderOpen, CheckSquare, Clock, TrendingUp } from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import { StatusBadge } from '../../components/common/StatusBadge'
import { formatDate } from '../../utils/formatters'
import { Link } from 'react-router-dom'

const STAT_CONFIGS = [
  { label: 'To Do',       statusKey: 'todo',        iconBg: '#FEF3C7', iconColor: '#D97706',  icon: Clock },
  { label: 'In Progress', statusKey: 'in_progress',  iconBg: '#EDE9FE', iconColor: '#7C3AED',  icon: TrendingUp },
  { label: 'Completed',   statusKey: 'completed',    iconBg: '#DCFCE7', iconColor: '#15803D',  icon: CheckSquare },
]

export function EmployeeDashboard() {
  const { user } = useAuth()
  const [tasks,    setTasks]    = useState([])
  const [projects, setProjects] = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/tasks/my'),
      api.get('/projects/my'),
    ]).then(([tR, pR]) => {
      setTasks(tR.data.data   ?? [])
      setProjects(pR.data.data ?? [])
    }).catch(() => {})
    .finally(() => setLoading(false))
  }, [])

  const todoTasks       = tasks.filter(t => t.status === 'todo').length
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length
  const completedTasks  = tasks.filter(t => t.status === 'completed').length

  const statValues = { todo: todoTasks, in_progress: inProgressTasks, completed: completedTasks }

  if (loading) return (
    <div style={{ textAlign: 'center', padding: 'var(--space-16)' }}>
      <div className="spinner spinner-lg" />
    </div>
  )

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Hello, {user?.name?.split(' ')[0] ?? 'Team'}!</h1>
          <p className="page-subtitle">Here's your work overview for today</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid-3" style={{ marginBottom: 'var(--space-6)' }}>
        {STAT_CONFIGS.map(cfg => {
          const Icon = cfg.icon
          return (
            <div key={cfg.label} className="stat-card">
              <div className="stat-icon" style={{ background: cfg.iconBg, color: cfg.iconColor }}>
                <Icon size={20} />
              </div>
              <div className="stat-card-body">
                <div className="stat-value">{statValues[cfg.statusKey]}</div>
                <div className="stat-label">{cfg.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid-2">
        {/* My Tasks */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">My Tasks</h3>
            <Link to="/employee/tasks" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          {tasks.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <p className="empty-state-title">No tasks assigned yet</p>
              <p className="empty-state-desc">Tasks assigned by Admin will appear here.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {tasks.slice(0, 5).map(task => (
                <div
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 'var(--space-3)',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--color-surface-raised)',
                    gap: 'var(--space-3)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight: 500,
                      fontSize: 'var(--text-sm)',
                      color: 'var(--color-text-primary)',
                      marginBottom: 2,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}>{task.title}</div>
                    {task.due_date && (
                      <div style={{ fontSize: 11, color: 'var(--color-text-disabled)' }}>
                        Due: {formatDate(task.due_date)}
                      </div>
                    )}
                  </div>
                  <StatusBadge status={task.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Projects */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">My Projects</h3>
            <Link to="/employee/projects" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          {projects.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <p className="empty-state-title">No projects assigned</p>
              <p className="empty-state-desc">Projects assigned by Admin will appear here.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {projects.slice(0, 4).map(p => (
                <div key={p.id} style={{ padding: 'var(--space-3) 0', borderBottom: '1px solid var(--color-border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                    <div style={{
                      fontWeight: 600,
                      fontSize: 'var(--text-sm)',
                      color: 'var(--color-text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '65%',
                    }}>
                      {p.project_title}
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
          )}
        </div>
      </div>
    </div>
  )
}

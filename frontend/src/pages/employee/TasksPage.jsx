import React, { useState, useEffect, useCallback } from 'react'
import { RefreshCw } from 'lucide-react'
import api from '../../services/api'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { useToast } from '../../components/common/Toast'
import { formatDate } from '../../utils/formatters'

const TABS = [
  { key:'',           label:'All' },
  { key:'todo',       label:'To Do' },
  { key:'in_progress',label:'In Progress' },
  { key:'completed',  label:'Completed' },
]
const STATUS_TRANSITIONS = {
  todo:        ['in_progress'],
  in_progress: ['completed', 'todo'],
  completed:   [],
}

export function EmployeeTasksPage() {
  const toast = useToast()
  const [tab,    setTab]    = useState('')
  const [tasks,  setTasks]  = useState([])
  const [loading,setLoading]= useState(true)
  const [viewModal, setViewModal] = useState(null)
  const [comment, setComment] = useState('')
  const [newStatus, setNewStatus] = useState('')
  const [acting, setActing] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    api.get('/tasks/my', { params: { status: tab || undefined } })
      .then(res => setTasks(res.data.data ?? []))
      .catch(() => toast.error('Failed to load tasks'))
      .finally(() => setLoading(false))
  }, [tab])

  useEffect(() => { load() }, [load])

  async function handleUpdate() {
    if (!comment.trim()) { toast.error('Comment is required'); return }
    setActing(true)
    try {
      await api.post(`/tasks/${viewModal.id}/updates`, { comment, new_status: newStatus || undefined })
      toast.success('Update submitted')
      setViewModal(null)
      load()
    } catch { toast.error('Failed to submit update') }
    finally { setActing(false) }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="page-subtitle">View and update your assigned tasks</p>
        </div>
        <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
      </div>

      <div className="tabs">
        {TABS.map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign:'center', padding:'var(--space-16)' }}><div className="spinner spinner-lg" /></div>
      ) : tasks.length === 0 ? (
        <div className="card"><div className="empty-state">
          <p className="empty-state-title">No tasks found</p>
          <p className="empty-state-desc">Tasks assigned to you will appear here.</p>
        </div></div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-3)' }}>
          {tasks.map(task => (
            <div key={task.id} className="card card-raised" style={{ cursor:'pointer' }}
              onClick={() => { setViewModal(task); setComment(''); setNewStatus('') }}>
              <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:'var(--space-4)' }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:600, color:'var(--color-text-primary)', marginBottom:'var(--space-1)' }}>{task.title}</div>
                  {task.description && (
                    <p style={{ fontSize:'var(--text-sm)', color:'var(--color-text-muted)', marginBottom:'var(--space-2)' }}>
                      {task.description}
                    </p>
                  )}
                  <div style={{ display:'flex', gap:'var(--space-4)', fontSize:'var(--text-xs)', color:'var(--color-text-muted)' }}>
                    {task.due_date && <span>Due: {formatDate(task.due_date)}</span>}
                    {task.priority && <span style={{ textTransform:'capitalize' }}>Priority: {task.priority}</span>}
                  </div>
                </div>
                <StatusBadge status={task.status} />
              </div>
            </div>
          ))}
        </div>
      )}

      {viewModal && (
        <Modal isOpen onClose={() => setViewModal(null)} title={viewModal.title}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setViewModal(null)}>Close</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={acting}>
                {acting ? <div className="spinner spinner-sm" /> : 'Submit Update'}
              </button>
            </>
          }
        >
          <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-4)' }}>
            {viewModal.description && (
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Description</div>
                <p style={{ fontSize:'var(--text-sm)' }}>{viewModal.description}</p>
              </div>
            )}
            <div style={{ display:'flex', gap:'var(--space-6)' }}>
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:2 }}>Current Status</div>
                <StatusBadge status={viewModal.status} />
              </div>
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:2 }}>Due Date</div>
                <div style={{ fontSize:'var(--text-sm)' }}>{formatDate(viewModal.due_date)}</div>
              </div>
            </div>
            <div className="divider" />
            <div className="form-group">
              <label className="form-label">Progress Update <span className="required">*</span></label>
              <textarea className="form-textarea" rows={3} value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder="Describe what you've done or any blockers…" />
            </div>
            {STATUS_TRANSITIONS[viewModal.status]?.length > 0 && (
              <div className="form-group">
                <label className="form-label">Change Status (optional)</label>
                <select className="form-select" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                  <option value="">Keep current ({viewModal.status})</option>
                  {STATUS_TRANSITIONS[viewModal.status].map(s => (
                    <option key={s} value={s}>{s.replace(/_/g,' ')}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}

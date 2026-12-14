import React, { useState, useEffect } from 'react'
import api from '../../services/api'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { useToast } from '../../components/common/Toast'
import { formatDate, truncate } from '../../utils/formatters'
import { RefreshCw, CheckSquare } from 'lucide-react'

export function EmployeeProjectsPage() {
  const toast = useToast()
  const [projects, setProjects] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [viewModal,setViewModal]= useState(null)
  const [updating, setUpdating] = useState(false)
  const [progressVal, setProgressVal] = useState(0)

  const load = () => {
    setLoading(true)
    api.get('/projects/my')
      .then(res => setProjects(res.data.data ?? []))
      .catch(() => toast.error('Failed to load projects'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  async function handleUpdateProgress() {
    setUpdating(true)
    try {
      await api.patch(`/projects/${viewModal.id}`, { progress_percentage: parseInt(progressVal) })
      toast.success('Progress updated')
      setViewModal(null)
      load()
    } catch { toast.error('Failed to update progress') }
    finally { setUpdating(false) }
  }

  if (loading) return <div style={{ textAlign:'center', padding:'var(--space-16)' }}><div className="spinner spinner-lg" /></div>

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Projects</h1>
          <p className="page-subtitle">Projects currently assigned to you</p>
        </div>
        <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
      </div>

      {projects.length === 0 ? (
        <div className="card"><div className="empty-state">
          <p className="empty-state-title">No projects assigned</p>
          <p className="empty-state-desc">Projects assigned by Admin will appear here.</p>
        </div></div>
      ) : (
        <div className="grid-2">
          {projects.map(p => (
            <div key={p.id} className="card card-glow" style={{ cursor:'pointer' }}
              onClick={() => { setViewModal(p); setProgressVal(p.progress_percentage) }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'var(--space-3)' }}>
                <code style={{ fontSize:'var(--text-xs)', color:'var(--color-primary-light)' }}>{p.project_code}</code>
                <StatusBadge status={p.status} />
              </div>
              <h3 style={{ fontSize:'var(--text-base)', fontWeight:600, color:'var(--color-text-primary)', marginBottom:'var(--space-3)' }}>
                {p.project_title}
              </h3>
              <p style={{ fontSize:'var(--text-sm)', color:'var(--color-text-muted)', marginBottom:'var(--space-4)' }}>
                Client: {p.client_name ?? '—'}
              </p>
              <div className="progress-bar" style={{ marginBottom:4 }}>
                <div className="progress-fill" style={{ width:`${p.progress_percentage}%` }} />
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'var(--text-xs)', color:'var(--color-text-muted)' }}>
                <span>{p.progress_percentage}% complete</span>
                <span>Due: {formatDate(p.expected_completion)}</span>
              </div>
              {p.tasks?.length > 0 && (
                <div style={{ display:'flex', alignItems:'center', gap:'var(--space-2)', marginTop:'var(--space-3)',
                  fontSize:'var(--text-xs)', color:'var(--color-text-muted)' }}>
                  <CheckSquare size={13} />
                  {p.tasks.filter(t => t.status === 'completed').length}/{p.tasks.length} tasks completed
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {viewModal && (
        <Modal isOpen onClose={() => setViewModal(null)} title={viewModal.project_title} size="lg"
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setViewModal(null)}>Close</button>
              <button className="btn btn-primary" onClick={handleUpdateProgress} disabled={updating}>
                {updating ? <div className="spinner spinner-sm" /> : 'Update Progress'}
              </button>
            </>
          }
        >
          <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-5)' }}>
            <div className="grid-2" style={{ gap:'var(--space-3)' }}>
              {[
                ['Code', viewModal.project_code],
                ['Client', viewModal.client_name ?? '—'],
                ['Service', viewModal.service_category],
                ['Status', <StatusBadge status={viewModal.status} />],
                ['Start', formatDate(viewModal.start_date)],
                ['Due', formatDate(viewModal.expected_completion)],
              ].map(([label, val]) => (
                <div key={label}>
                  <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:2 }}>{label}</div>
                  <div style={{ fontSize:'var(--text-sm)', color:'var(--color-text-primary)' }}>{val}</div>
                </div>
              ))}
            </div>
            {viewModal.project_description && (
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Description</div>
                <p style={{ fontSize:'var(--text-sm)' }}>{viewModal.project_description}</p>
              </div>
            )}
            <div>
              <label className="form-label">Update Progress ({progressVal}%)</label>
              <input type="range" min={0} max={100} value={progressVal}
                onChange={e => setProgressVal(e.target.value)}
                style={{ width:'100%', accentColor:'var(--color-primary)' }} />
            </div>
            {viewModal.tasks?.length > 0 && (
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:8 }}>Checklist</div>
                {viewModal.tasks.map(task => (
                  <div key={task.id} style={{
                    display:'flex', alignItems:'center', gap:'var(--space-3)',
                    padding:'var(--space-2) 0', borderBottom:'1px solid var(--color-border-subtle)',
                  }}>
                    <div style={{
                      width:16, height:16, borderRadius:'50%', border:'2px solid',
                      borderColor: task.status === 'completed' ? 'var(--color-success)' : 'var(--color-border)',
                      background: task.status === 'completed' ? 'var(--color-success-bg)' : 'transparent',
                      flexShrink:0,
                    }} />
                    <span style={{
                      flex:1, fontSize:'var(--text-sm)',
                      color: task.status === 'completed' ? 'var(--color-text-muted)' : 'var(--color-text-primary)',
                      textDecoration: task.status === 'completed' ? 'line-through' : 'none',
                    }}>{task.title}</span>
                    <StatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}

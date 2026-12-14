import React, { useState, useEffect } from 'react'
import { RefreshCw, CheckSquare } from 'lucide-react'
import api from '../../services/api'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { useToast } from '../../components/common/Toast'
import { formatDate, truncate } from '../../utils/formatters'

export function ClientProjectsPage() {
  const toast = useToast()
  const [projects, setProjects] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [viewModal,setViewModal]= useState(null)

  const load = () => {
    setLoading(true)
    api.get('/projects/my')
      .then(res => setProjects(res.data.data ?? []))
      .catch(() => toast.error('Failed to load projects'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  if (loading) return <div style={{ textAlign:'center', padding:'var(--space-16)' }}><div className="spinner spinner-lg" /></div>

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Projects</h1>
          <p className="page-subtitle">Monitor your project progress in real time</p>
        </div>
        <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
      </div>

      {projects.length === 0 ? (
        <div className="card"><div className="empty-state">
          <p className="empty-state-title">No projects yet</p>
          <p className="empty-state-desc">Your projects will appear here once a quotation is accepted.</p>
        </div></div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-4)' }}>
          {projects.map(p => (
            <div key={p.id} className="card" style={{ cursor:'pointer' }}
              onClick={() => setViewModal(p)}>
              <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:'var(--space-4)', marginBottom:'var(--space-4)' }}>
                <div>
                  <code style={{ fontSize:'var(--text-xs)', color:'var(--color-primary-light)' }}>{p.project_code}</code>
                  <h3 style={{ fontSize:'var(--text-lg)', fontWeight:600, color:'var(--color-text-primary)', margin:'var(--space-1) 0' }}>
                    {p.project_title}
                  </h3>
                  <span className="badge badge-draft">{p.service_category}</span>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="progress-bar" style={{ marginBottom:'var(--space-2)' }}>
                <div className="progress-fill" style={{ width:`${p.progress_percentage}%` }} />
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'var(--text-sm)', color:'var(--color-text-muted)' }}>
                <span>{p.progress_percentage}% complete</span>
                {p.tasks && (
                  <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                    <CheckSquare size={13} />
                    {p.tasks.filter(t => t.status === 'completed').length}/{p.tasks.length} tasks
                  </span>
                )}
                <span>Due: {formatDate(p.expected_completion)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewModal && (
        <Modal isOpen onClose={() => setViewModal(null)} title={viewModal.project_title} size="lg"
          footer={<button className="btn btn-ghost" onClick={() => setViewModal(null)}>Close</button>}
        >
          <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-5)' }}>
            <div className="grid-2" style={{ gap:'var(--space-3)' }}>
              {[
                ['Project Code', viewModal.project_code],
                ['Status', <StatusBadge status={viewModal.status} />],
                ['Service', viewModal.service_category],
                ['Start Date', formatDate(viewModal.start_date)],
                ['Expected Completion', formatDate(viewModal.expected_completion)],
                ['Progress', `${viewModal.progress_percentage}%`],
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
            {viewModal.requirements && (
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Your Requirements</div>
                <p style={{ fontSize:'var(--text-sm)' }}>{viewModal.requirements}</p>
              </div>
            )}
            {viewModal.tasks?.length > 0 && (
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:8 }}>Project Checklist (read-only)</div>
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

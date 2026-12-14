import React, { useState, useEffect, useCallback } from 'react'
import { Search, Eye, Edit2, UserCheck, RefreshCw, Plus, CheckSquare } from 'lucide-react'
import { projectService } from '../../services/projectService'
import { employeeService } from '../../services/employeeService'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { Pagination } from '../../components/common/Pagination'
import { useToast } from '../../components/common/Toast'
import { formatDate, formatStatus, truncate } from '../../utils/formatters'

const TABS = [
  { key: '',            label: 'All' },
  { key: 'not_started', label: 'Not Started' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'on_hold',     label: 'On Hold' },
  { key: 'completed',   label: 'Completed' },
]

const STATUS_OPTIONS = ['not_started','in_progress','on_hold','completed','rejected']

export function ProjectsPage() {
  const toast = useToast()
  const [tab,     setTab]     = useState('')
  const [search,  setSearch]  = useState('')
  const [items,   setItems]   = useState([])
  const [total,   setTotal]   = useState(0)
  const [page,    setPage]    = useState(1)
  const [loading, setLoading] = useState(true)
  const [viewModal,   setViewModal]   = useState(null)
  const [editModal,   setEditModal]   = useState(null)
  const [assignModal, setAssignModal] = useState(null)
  const [taskModal,   setTaskModal]   = useState(null)
  const [acting, setActing] = useState(false)
  const perPage = 20

  const load = useCallback(() => {
    setLoading(true)
    projectService.list({ status: tab || undefined, search: search || undefined, page, per_page: perPage })
      .then(res => {
        setItems(res.data.data?.items ?? [])
        setTotal(res.data.data?.total ?? 0)
      })
      .catch(() => toast.error('Failed to load projects'))
      .finally(() => setLoading(false))
  }, [tab, search, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [tab, search])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Monitor all active and completed projects</p>
        </div>
        <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
      </div>

      <div className="tabs">
        {TABS.map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap" style={{ flex:1 }}>
          <Search size={16} className="search-icon" />
          <input className="form-input" placeholder="Search projects…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card" style={{ padding:0 }}>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Project</th>
                <th>Client</th>
                <th>Service</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Assigned To</th>
                <th>Due Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} style={{ textAlign:'center', padding:'var(--space-10)' }}>
                  <div className="spinner" /></td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={9}>
                  <div className="empty-state">
                    <div className="empty-state-icon"><Search size={28} /></div>
                    <p className="empty-state-title">No projects yet</p>
                    <p className="empty-state-desc">Projects are created when a quotation is accepted.</p>
                  </div>
                </td></tr>
              ) : items.map(p => {
                const lead = p.assignments?.find(a => a.is_lead && a.is_active)
                return (
                  <tr key={p.id}>
                    <td><code style={{ fontSize:'var(--text-xs)', color:'var(--color-primary-light)' }}>{p.project_code}</code></td>
                    <td>
                      <div style={{ fontWeight:600, color:'var(--color-text-primary)' }}>{truncate(p.project_title, 36)}</div>
                    </td>
                    <td>{p.client_name ?? '—'}</td>
                    <td><span className="badge badge-draft" style={{ fontSize:10 }}>{p.service_category}</span></td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:'var(--space-2)' }}>
                        <div className="progress-bar" style={{ flex:1, minWidth:60 }}>
                          <div className="progress-fill" style={{ width:`${p.progress_percentage}%` }} />
                        </div>
                        <span style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', whiteSpace:'nowrap' }}>
                          {p.progress_percentage}%
                        </span>
                      </div>
                    </td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>{lead?.employee?.full_name ?? <span style={{ color:'var(--color-warning)', fontSize:'var(--text-xs)' }}>Unassigned</span>}</td>
                    <td>{p.expected_completion ? formatDate(p.expected_completion) : '—'}</td>
                    <td>
                      <div style={{ display:'flex', gap:'var(--space-1)' }}>
                        <button className="btn btn-ghost btn-sm" title="View" onClick={() => setViewModal(p)}><Eye size={15} /></button>
                        <button className="btn btn-ghost btn-sm" title="Edit" onClick={() => setEditModal(p)}><Edit2 size={15} /></button>
                        <button className="btn btn-ghost btn-sm" title="Assign employee" onClick={() => setAssignModal(p)}><UserCheck size={15} /></button>
                        <button className="btn btn-ghost btn-sm" title="Manage checklist" onClick={() => setTaskModal(p)}><CheckSquare size={15} /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={Math.ceil(total/perPage)} total={total}
          perPage={perPage} onPageChange={setPage} />
      </div>

      {viewModal && (
        <ProjectViewModal project={viewModal} onClose={() => setViewModal(null)} />
      )}
      {editModal && (
        <ProjectEditModal project={editModal} onClose={() => setEditModal(null)}
          onSaved={() => { setEditModal(null); load() }} toast={toast} />
      )}
      {assignModal && (
        <AssignEmployeeModal project={assignModal} onClose={() => setAssignModal(null)}
          onSaved={() => { setAssignModal(null); load() }} toast={toast} />
      )}
      {taskModal && (
        <TaskChecklist project={taskModal} onClose={() => setTaskModal(null)} toast={toast} />
      )}
    </div>
  )
}

function ProjectViewModal({ project, onClose }) {
  const [detail, setDetail] = useState(project)
  useEffect(() => {
    projectService.get(project.id)
      .then(res => setDetail(res.data.data))
      .catch(() => {})
  }, [project.id])

  return (
    <Modal isOpen onClose={onClose} title="Project Details" size="lg"
      footer={<button className="btn btn-ghost" onClick={onClose}>Close</button>}
    >
      <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-5)' }}>
        <div className="grid-2" style={{ gap:'var(--space-3)' }}>
          {[
            ['Project Code', detail.project_code],
            ['Status', <StatusBadge status={detail.status} />],
            ['Client', detail.client_name ?? '—'],
            ['Service', detail.service_category],
            ['Start Date', formatDate(detail.start_date)],
            ['Expected Completion', formatDate(detail.expected_completion)],
            ['Progress', `${detail.progress_percentage}%`],
            ['Department', detail.department?.name ?? '—'],
          ].map(([label, val]) => (
            <div key={label}>
              <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:2 }}>{label}</div>
              <div style={{ fontSize:'var(--text-sm)', color:'var(--color-text-primary)' }}>{val}</div>
            </div>
          ))}
        </div>
        {detail.project_description && (
          <div>
            <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Description</div>
            <p style={{ fontSize:'var(--text-sm)', lineHeight:'var(--lh-relaxed)' }}>{detail.project_description}</p>
          </div>
        )}
        {detail.assignments?.length > 0 && (
          <div>
            <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:8 }}>Assignments</div>
            {detail.assignments.filter(a => a.is_active).map(a => (
              <div key={a.id} style={{ display:'flex', alignItems:'center', gap:'var(--space-2)', marginBottom:'var(--space-2)' }}>
                <div style={{
                  width:32, height:32, borderRadius:'50%',
                  background:'var(--color-primary-glow)',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:'var(--text-xs)', fontWeight:700, color:'var(--color-primary-light)',
                }}>
                  {(a.employee?.full_name ?? '?')[0]}
                </div>
                <div>
                  <div style={{ fontSize:'var(--text-sm)', fontWeight:600, color:'var(--color-text-primary)' }}>{a.employee?.full_name}</div>
                  <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)' }}>
                    {a.is_lead ? 'Lead' : 'Team'} · {a.is_auto ? 'Auto-assigned' : 'Manually assigned'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}

function ProjectEditModal({ project, onClose, onSaved, toast }) {
  const [status, setStatus] = useState(project.status)
  const [progress, setProgress] = useState(project.progress_percentage)
  const [notes, setNotes] = useState(project.internal_notes || '')
  const [expectedCompletion, setExpectedCompletion] = useState(project.expected_completion || '')
  const [loading, setLoading] = useState(false)

  async function handleSave() {
    setLoading(true)
    try {
      await projectService.update(project.id, {
        status, progress_percentage: parseInt(progress), internal_notes: notes,
        expected_completion: expectedCompletion || null,
      })
      toast.success('Project updated')
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update project')
    } finally { setLoading(false) }
  }

  return (
    <Modal isOpen onClose={onClose} title={`Edit — ${project.project_title}`}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? <div className="spinner spinner-sm" /> : 'Save Changes'}
          </button>
        </>
      }
    >
      <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-4)' }}>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{formatStatus(s)}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Progress ({progress}%)</label>
          <input type="range" min={0} max={100} value={progress}
            onChange={e => setProgress(e.target.value)}
            style={{ width:'100%', accentColor:'var(--color-primary)' }} />
        </div>
        <div className="form-group">
          <label className="form-label">Expected Completion</label>
          <input className="form-input" type="date" value={expectedCompletion}
            onChange={e => setExpectedCompletion(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Internal Notes</label>
          <textarea className="form-textarea" rows={4} value={notes}
            onChange={e => setNotes(e.target.value)} placeholder="Internal notes…" />
        </div>
      </div>
    </Modal>
  )
}

function AssignEmployeeModal({ project, onClose, onSaved, toast }) {
  const [employees, setEmployees] = useState([])
  const [empId, setEmpId] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    employeeService.list({ is_active: true, per_page: 100 })
      .then(res => setEmployees(res.data.data?.items ?? []))
      .catch(() => toast.error('Failed to load employees'))
  }, [])

  async function handleAssign() {
    if (!empId) { toast.error('Select an employee'); return }
    setLoading(true)
    try {
      await projectService.assign(project.id, { employee_id: parseInt(empId), notes })
      toast.success('Employee assigned')
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign')
    } finally { setLoading(false) }
  }

  return (
    <Modal isOpen onClose={onClose} title={`Assign Employee — ${project.project_code}`}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleAssign} disabled={loading}>
            {loading ? <div className="spinner spinner-sm" /> : 'Assign'}
          </button>
        </>
      }
    >
      <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-4)' }}>
        <div className="form-group">
          <label className="form-label">Select Employee <span className="required">*</span></label>
          <select className="form-select" value={empId} onChange={e => setEmpId(e.target.value)}>
            <option value="">Choose employee…</option>
            {employees.map(e => (
              <option key={e.id} value={e.id}>
                {e.full_name} — {e.department?.name ?? 'No dept'}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Notes (optional)</label>
          <textarea className="form-textarea" rows={2} value={notes}
            onChange={e => setNotes(e.target.value)} placeholder="Assignment notes…" />
        </div>
      </div>
    </Modal>
  )
}

function TaskChecklist({ project, onClose, toast }) {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [newTask, setNewTask] = useState('')
  const [adding, setAdding] = useState(false)

  const loadTasks = () => {
    setLoading(true)
    projectService.getTasks(project.id)
      .then(res => setTasks(res.data.data ?? []))
      .catch(() => toast.error('Failed to load tasks'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { loadTasks() }, [project.id])

  async function handleAddTask() {
    if (!newTask.trim()) return
    setAdding(true)
    try {
      await projectService.addTask(project.id, { title: newTask.trim() })
      setNewTask('')
      loadTasks()
    } catch { toast.error('Failed to add task') }
    finally { setAdding(false) }
  }

  return (
    <Modal isOpen onClose={onClose} title={`Checklist — ${project.project_title}`} size="lg"
      footer={<button className="btn btn-ghost" onClick={onClose}>Close</button>}
    >
      <div style={{ display:'flex', gap:'var(--space-2)', marginBottom:'var(--space-4)' }}>
        <input className="form-input" value={newTask}
          onChange={e => setNewTask(e.target.value)}
          placeholder="Add new task…"
          onKeyDown={e => { if (e.key === 'Enter') handleAddTask() }}
          style={{ flex:1 }}
        />
        <button className="btn btn-primary btn-sm" onClick={handleAddTask} disabled={adding}>
          {adding ? <div className="spinner spinner-sm" /> : <Plus size={16} />}
        </button>
      </div>
      {loading ? (
        <div style={{ textAlign:'center', padding:'var(--space-6)' }}><div className="spinner" /></div>
      ) : tasks.length === 0 ? (
        <div className="empty-state" style={{ padding:'var(--space-8)' }}>
          <p className="empty-state-title">No tasks yet</p>
          <p className="empty-state-desc">Add checklist items above.</p>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-2)' }}>
          {tasks.map(task => (
            <div key={task.id} style={{
              display:'flex', alignItems:'center', gap:'var(--space-3)',
              padding:'var(--space-3)', borderRadius:'var(--radius-md)',
              background:'var(--color-surface-raised)',
            }}>
              <div style={{
                width:20, height:20, borderRadius:'50%',
                border:'2px solid',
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
    </Modal>
  )
}

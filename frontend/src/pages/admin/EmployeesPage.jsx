import React, { useState, useEffect, useCallback } from 'react'
import { Search, Plus, Eye, Edit2, RefreshCw, UserCog } from 'lucide-react'
import { employeeService } from '../../services/employeeService'
import { settingsService } from '../../services/settingsService'
import { Modal } from '../../components/common/Modal'
import { Pagination } from '../../components/common/Pagination'
import { useToast } from '../../components/common/Toast'
import { formatDate } from '../../utils/formatters'

export function EmployeesPage() {
  const toast = useToast()
  const [items,   setItems]   = useState([])
  const [total,   setTotal]   = useState(0)
  const [page,    setPage]    = useState(1)
  const [search,  setSearch]  = useState('')
  const [loading, setLoading] = useState(true)
  const [createModal, setCreateModal] = useState(false)
  const [editModal,   setEditModal]   = useState(null)
  const [depts, setDepts] = useState([])
  const perPage = 20

  const load = useCallback(() => {
    setLoading(true)
    employeeService.list({ search: search || undefined, page, per_page: perPage })
      .then(res => { setItems(res.data.data?.items ?? []); setTotal(res.data.data?.total ?? 0) })
      .catch(() => toast.error('Failed to load employees'))
      .finally(() => setLoading(false))
  }, [search, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [search])
  useEffect(() => {
    settingsService.getDepts()
      .then(res => setDepts(res.data.data ?? []))
      .catch(() => {})
  }, [])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="page-subtitle">Manage team members, departments and designations</p>
        </div>
        <div style={{ display:'flex', gap:'var(--space-2)' }}>
          <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
          <button className="btn btn-primary" onClick={() => setCreateModal(true)}>
            <Plus size={16} /> Add Employee
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap" style={{ flex:1 }}>
          <Search size={16} className="search-icon" />
          <input className="form-input" placeholder="Search employees…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card" style={{ padding:0 }}>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Joining Date</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign:'center', padding:'var(--space-10)' }}><div className="spinner" /></td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={8}>
                  <div className="empty-state">
                    <div className="empty-state-icon"><UserCog size={28} /></div>
                    <p className="empty-state-title">No employees added yet</p>
                    <p className="empty-state-desc">Click "Add Employee" to create the first team member.</p>
                  </div>
                </td></tr>
              ) : items.map(e => (
                <tr key={e.id}>
                  <td><code style={{ fontSize:'var(--text-xs)', color:'var(--color-primary-light)' }}>{e.employee_code}</code></td>
                  <td><div style={{ fontWeight:600, color:'var(--color-text-primary)' }}>{e.full_name}</div></td>
                  <td style={{ fontSize:'var(--text-sm)' }}>{e.email}</td>
                  <td>{e.department?.name ?? '—'}</td>
                  <td>{e.designation || '—'}</td>
                  <td>{formatDate(e.joining_date)}</td>
                  <td>
                    <span className={`badge ${e.is_active ? 'badge-active' : 'badge-rejected'}`}>
                      {e.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditModal(e)}>
                      <Edit2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={Math.ceil(total/perPage)} total={total}
          perPage={perPage} onPageChange={setPage} />
      </div>

      {createModal && (
        <EmployeeFormModal depts={depts} onClose={() => setCreateModal(false)}
          onSaved={() => { setCreateModal(false); load() }} toast={toast} />
      )}
      {editModal && (
        <EmployeeFormModal employee={editModal} depts={depts}
          onClose={() => setEditModal(null)} onSaved={() => { setEditModal(null); load() }} toast={toast} />
      )}
    </div>
  )
}

function EmployeeFormModal({ employee, depts, onClose, onSaved, toast }) {
  const isEdit = !!employee
  const [form, setForm] = useState({
    full_name:     employee?.full_name    ?? '',
    email:         employee?.email        ?? '',
    password:      '',
    phone:         employee?.phone        ?? '',
    department_id: employee?.department?.id ?? '',
    designation:   employee?.designation  ?? '',
    joining_date:  employee?.joining_date ?? '',
    is_active:     employee?.is_active    ?? true,
  })
  const [loading, setLoading] = useState(false)

  const f = k => ({ value: form[k], onChange: e => setForm(p => ({ ...p, [k]: e.target.value })) })

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.full_name || (!isEdit && !form.email)) {
      toast.error('Full name and email are required.')
      return
    }
    setLoading(true)
    try {
      const payload = { ...form, department_id: form.department_id || null }
      if (!isEdit) {
        if (!payload.password) payload.password = 'changeme123'
        await employeeService.create(payload)
        toast.success('Employee created')
      } else {
        await employeeService.update(employee.id, payload)
        toast.success('Employee updated')
      }
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save employee')
    } finally { setLoading(false) }
  }

  return (
    <Modal isOpen onClose={onClose} title={isEdit ? `Edit — ${employee.full_name}` : 'Add Employee'}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? <div className="spinner spinner-sm" /> : isEdit ? 'Save Changes' : 'Create Employee'}
          </button>
        </>
      }
    >
      <form style={{ display:'flex', flexDirection:'column', gap:'var(--space-4)' }}>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Full Name <span className="required">*</span></label>
            <input className="form-input" {...f('full_name')} placeholder="Full name" />
          </div>
          {!isEdit && (
            <div className="form-group">
              <label className="form-label">Email <span className="required">*</span></label>
              <input className="form-input" type="email" {...f('email')} placeholder="Email address" />
            </div>
          )}
          {!isEdit && (
            <div className="form-group">
              <label className="form-label">Password (default: changeme123)</label>
              <input className="form-input" type="password" {...f('password')} placeholder="Leave blank for default" />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="form-input" {...f('phone')} placeholder="+91 XXXXX XXXXX" />
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <select className="form-select" {...f('department_id')}>
              <option value="">Select department…</option>
              {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Designation</label>
            <input className="form-input" {...f('designation')} placeholder="e.g. SEO Analyst" />
          </div>
          <div className="form-group">
            <label className="form-label">Joining Date</label>
            <input className="form-input" type="date" {...f('joining_date')} />
          </div>
          {isEdit && (
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.is_active}
                onChange={e => setForm(p => ({ ...p, is_active: e.target.value === 'true' }))}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          )}
        </div>
      </form>
    </Modal>
  )
}

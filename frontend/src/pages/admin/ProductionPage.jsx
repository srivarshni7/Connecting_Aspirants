import React, { useState, useEffect, useCallback } from 'react'
import { Plus, RefreshCw, BarChart2, Edit2, AlertTriangle } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts'
import { productionService } from '../../services/productionService'
import { employeeService } from '../../services/employeeService'
import { Modal } from '../../components/common/Modal'
import { Pagination } from '../../components/common/Pagination'
import { useToast } from '../../components/common/Toast'
import { formatDate } from '../../utils/formatters'

const DEPT_COLORS = {
  direct_marketing: '#6C63FF',
  web_development:  '#FF6584',
  seo:              '#43E6D3',
  graphic_design:   '#FFB547',
  digital_marketing:'#4ECB71',
  operations:       '#A0A0C0',
}

export function ProductionPage() {
  const toast = useToast()
  const [tab, setTab] = useState('overview')   // overview | entry | records
  const [summary, setSummary] = useState(null)
  const [records, setRecords] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [createModal, setCreateModal] = useState(false)
  const [editModal, setEditModal] = useState(null)
  const [employees, setEmployees] = useState([])
  const [categories, setCategories] = useState({})

  // Filters
  const [filterEmp,  setFilterEmp]  = useState('')
  const [filterDept, setFilterDept] = useState('')
  const [filterFrom, setFilterFrom] = useState('')
  const [filterTo,   setFilterTo]   = useState('')
  const perPage = 20

  useEffect(() => {
    employeeService.list({ is_active:true, per_page:100 })
      .then(res => setEmployees(res.data.data?.items ?? []))
    productionService.categories()
      .then(res => setCategories(res.data.data ?? {}))
  }, [])

  const loadSummary = useCallback(() => {
    productionService.getSummary({
      employee_id:     filterEmp  || undefined,
      department_slug: filterDept || undefined,
      date_from:       filterFrom || undefined,
      date_to:         filterTo   || undefined,
    })
      .then(res => setSummary(res.data.data))
      .catch(() => toast.error('Failed to load summary'))
      .finally(() => setLoading(false))
  }, [filterEmp, filterDept, filterFrom, filterTo])

  const loadRecords = useCallback(() => {
    setLoading(true)
    productionService.listRecords({
      employee_id:     filterEmp  || undefined,
      department_slug: filterDept || undefined,
      date_from:       filterFrom || undefined,
      date_to:         filterTo   || undefined,
      page, per_page: perPage,
    })
      .then(res => { setRecords(res.data.data?.items ?? []); setTotal(res.data.data?.total ?? 0) })
      .catch(() => toast.error('Failed to load records'))
      .finally(() => setLoading(false))
  }, [filterEmp, filterDept, filterFrom, filterTo, page])

  useEffect(() => {
    setLoading(true)
    if (tab === 'overview') loadSummary()
    else if (tab === 'records') loadRecords()
    else setLoading(false)
  }, [tab, loadSummary, loadRecords])

  const deptSlugs = Object.keys(categories)

  // Build bar chart data from summary
  const chartData = summary?.activities
    ? Object.entries(
        summary.activities.reduce((acc, item) => {
          acc[item.department_slug] = (acc[item.department_slug] || 0) + item.total_quantity
          return acc
        }, {})
      ).map(([dept, total]) => ({ dept: dept.replace(/_/g,' '), total }))
    : []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Production Report</h1>
          <p className="page-subtitle">Track daily employee activity — Admin only</p>
        </div>
        <div style={{ display:'flex', gap:'var(--space-2)' }}>
          <button className="btn btn-ghost" onClick={() => { if(tab==='overview') loadSummary(); else loadRecords() }}>
            <RefreshCw size={16} />
          </button>
          <button className="btn btn-primary" onClick={() => setCreateModal(true)}>
            <Plus size={16} /> Add Entry
          </button>
        </div>
      </div>

      {/* Production percentage notice */}
      {summary && !summary.percentage_configured && (
        <div className="alert alert-warning" style={{ marginBottom:'var(--space-4)' }}>
          <AlertTriangle size={16} />
          <span>{summary.percentage_note}</span>
        </div>
      )}

      <div className="tabs">
        {[
          { key:'overview', label:'Overview' },
          { key:'entry',    label:'Daily Entry' },
          { key:'records',  label:'Records' },
        ].map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {/* Shared filters */}
      <div className="filter-bar">
        <div className="form-group" style={{ flex:'0 0 180px' }}>
          <select className="form-select" value={filterEmp} onChange={e => setFilterEmp(e.target.value)}>
            <option value="">All employees</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
        </div>
        <div className="form-group" style={{ flex:'0 0 180px' }}>
          <select className="form-select" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
            <option value="">All departments</option>
            {deptSlugs.map(d => <option key={d} value={d}>{d.replace(/_/g,' ')}</option>)}
          </select>
        </div>
        <input className="form-input" type="date" value={filterFrom}
          onChange={e => setFilterFrom(e.target.value)} style={{ flex:'0 0 150px' }} placeholder="From" />
        <input className="form-input" type="date" value={filterTo}
          onChange={e => setFilterTo(e.target.value)} style={{ flex:'0 0 150px' }} placeholder="To" />
      </div>

      {loading ? (
        <div style={{ textAlign:'center', padding:'var(--space-16)' }}><div className="spinner spinner-lg" /></div>
      ) : (
        <>
          {tab === 'overview' && summary && (
            <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-6)' }}>
              {/* Bar chart */}
              {chartData.length > 0 && (
                <div className="card">
                  <div className="card-header"><h3 className="card-title">Activity by Department</h3></div>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={chartData} margin={{ top:5, right:10, left:-20, bottom:5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" />
                      <XAxis dataKey="dept" tick={{ fill:'var(--color-text-muted)', fontSize:11 }} />
                      <YAxis tick={{ fill:'var(--color-text-muted)', fontSize:11 }} allowDecimals={false} />
                      <Tooltip contentStyle={{
                        background:'var(--color-surface-raised)',
                        border:'1px solid var(--color-border)',
                        borderRadius:'var(--radius-md)',
                        color:'var(--color-text-primary)',
                      }} />
                      <Bar dataKey="total" radius={[6,6,0,0]}>
                        {chartData.map((entry, i) => (
                          <Cell key={i} fill={Object.values(DEPT_COLORS)[i % 6]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Activity breakdown */}
              <div className="card">
                <div className="card-header"><h3 className="card-title">Activity Totals</h3></div>
                {summary.activities.length === 0 ? (
                  <div className="empty-state" style={{ padding:'var(--space-8)' }}>
                    <p className="empty-state-title">No production records found</p>
                    <p className="empty-state-desc">Use "Add Entry" to record daily activities.</p>
                  </div>
                ) : (
                  <div className="table-wrapper" style={{ marginTop:'var(--space-2)' }}>
                    <table className="table">
                      <thead>
                        <tr><th>Department</th><th>Activity</th><th>Total Qty</th></tr>
                      </thead>
                      <tbody>
                        {summary.activities.map((a, i) => (
                          <tr key={i}>
                            <td>
                              <span className="badge badge-draft" style={{ textTransform:'capitalize' }}>
                                {a.department_slug.replace(/_/g,' ')}
                              </span>
                            </td>
                            <td>{a.activity_name}</td>
                            <td style={{ fontWeight:600, color:'var(--color-primary-light)' }}>
                              {a.total_quantity}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'entry' && (
            <div className="card">
              <div style={{ textAlign:'center', padding:'var(--space-10)' }}>
                <BarChart2 size={48} style={{ color:'var(--color-primary-light)', margin:'0 auto var(--space-4)' }} />
                <h3 style={{ marginBottom:'var(--space-3)' }}>Daily Entry Form</h3>
                <p style={{ color:'var(--color-text-muted)', marginBottom:'var(--space-6)' }}>
                  Click "Add Entry" to record production data for an employee and department.
                </p>
                <button className="btn btn-primary" onClick={() => setCreateModal(true)}>
                  <Plus size={16} /> Add Production Entry
                </button>
              </div>
            </div>
          )}

          {tab === 'records' && (
            <div className="card" style={{ padding:0 }}>
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr><th>Employee</th><th>Date</th><th>Department</th><th>Activities</th><th>Comments</th><th></th></tr>
                  </thead>
                  <tbody>
                    {records.length === 0 ? (
                      <tr><td colSpan={6}>
                        <div className="empty-state" style={{ padding:'var(--space-8)' }}>
                          <p className="empty-state-title">No records found</p>
                        </div>
                      </td></tr>
                    ) : records.map(r => (
                      <tr key={r.id}>
                        <td><div style={{ fontWeight:600, color:'var(--color-text-primary)' }}>{r.employee_name}</div></td>
                        <td>{formatDate(r.report_date)}</td>
                        <td><span className="badge badge-draft" style={{ textTransform:'capitalize' }}>
                          {r.department_slug.replace(/_/g,' ')}
                        </span></td>
                        <td>
                          {r.entries?.filter(e => e.quantity > 0).map(e => (
                            <div key={e.id} style={{ fontSize:'var(--text-xs)', color:'var(--color-text-secondary)' }}>
                              {e.activity_name}: <strong>{e.quantity}</strong>
                            </div>
                          ))}
                        </td>
                        <td style={{ maxWidth:160, fontSize:'var(--text-xs)', color:'var(--color-text-muted)' }}>
                          {r.comments || '—'}
                        </td>
                        <td>
                          <button className="btn btn-ghost btn-sm" onClick={() => setEditModal(r)}>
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
          )}
        </>
      )}

      {createModal && (
        <ProductionEntryModal
          employees={employees} categories={categories}
          onClose={() => setCreateModal(false)}
          onSaved={() => { setCreateModal(false); if(tab==='overview') loadSummary(); else loadRecords() }}
          toast={toast}
        />
      )}

      {editModal && (
        <ProductionEntryModal
          record={editModal}
          employees={employees} categories={categories}
          onClose={() => setEditModal(null)}
          onSaved={() => { setEditModal(null); if(tab==='overview') loadSummary(); else loadRecords() }}
          toast={toast}
        />
      )}
    </div>
  )
}

function ProductionEntryModal({ record, employees, categories, onClose, onSaved, toast }) {
  const isEdit = !!record
  const [empId,       setEmpId]       = useState(record?.employee_id ?? '')
  const [reportDate,  setReportDate]  = useState(record?.report_date ?? new Date().toISOString().split('T')[0])
  const [deptSlug,    setDeptSlug]    = useState(record?.department_slug ?? '')
  const [comments,    setComments]    = useState(record?.comments ?? '')
  const [entries,     setEntries]     = useState({})   // { category_id: quantity }
  const [loading,     setLoading]     = useState(false)

  const deptSlugs = Object.keys(categories)
  const currentCats = categories[deptSlug] ?? []

  useEffect(() => {
    if (isEdit && record.entries) {
      const init = {}
      record.entries.forEach(e => { init[e.category_id] = e.quantity })
      setEntries(init)
    }
  }, [record])

  useEffect(() => {
    if (!deptSlug) return
    // init entries for new dept
    const cats = categories[deptSlug] ?? []
    const init = {}
    cats.forEach(c => { init[c.id] = entries[c.id] ?? 0 })
    setEntries(init)
  }, [deptSlug])

  async function handleSave() {
    if (!empId || !reportDate || !deptSlug) {
      toast.error('Employee, date and department are required.')
      return
    }
    const payload = {
      employee_id: parseInt(empId),
      report_date: reportDate,
      department_slug: deptSlug,
      comments,
      entries: Object.entries(entries).map(([cat_id, qty]) => ({
        category_id: parseInt(cat_id),
        quantity: parseInt(qty) || 0,
      })),
    }
    setLoading(true)
    try {
      if (isEdit) {
        await productionService.updateRecord(record.id, payload)
        toast.success('Record updated')
      } else {
        await productionService.createRecord(payload)
        toast.success('Production entry saved')
      }
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save entry')
    } finally { setLoading(false) }
  }

  return (
    <Modal isOpen onClose={onClose} title={isEdit ? 'Edit Production Entry' : 'Add Production Entry'} size="lg"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? <div className="spinner spinner-sm" /> : isEdit ? 'Save Changes' : 'Save Entry'}
          </button>
        </>
      }
    >
      <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-4)' }}>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Employee <span className="required">*</span></label>
            <select className="form-select" value={empId} onChange={e => setEmpId(e.target.value)} disabled={isEdit}>
              <option value="">Select employee…</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Report Date <span className="required">*</span></label>
            <input className="form-input" type="date" value={reportDate}
              onChange={e => setReportDate(e.target.value)} disabled={isEdit} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Department <span className="required">*</span></label>
          <select className="form-select" value={deptSlug} onChange={e => setDeptSlug(e.target.value)} disabled={isEdit}>
            <option value="">Select department…</option>
            {deptSlugs.map(d => <option key={d} value={d}>{d.replace(/_/g,' ')}</option>)}
          </select>
        </div>

        {deptSlug && currentCats.length > 0 && (
          <div className="card" style={{ background:'var(--color-surface-raised)' }}>
            <div style={{ fontWeight:600, color:'var(--color-text-primary)', marginBottom:'var(--space-4)', fontSize:'var(--text-sm)' }}>
              Activity Quantities
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-3)' }}>
              {currentCats.map(cat => (
                <div key={cat.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:'var(--space-4)' }}>
                  <label style={{ fontSize:'var(--text-sm)', color:'var(--color-text-secondary)', flex:1 }}>
                    {cat.activity_name}
                  </label>
                  <input
                    type="number" min="0" value={entries[cat.id] ?? 0}
                    onChange={e => setEntries(prev => ({ ...prev, [cat.id]: parseInt(e.target.value) || 0 }))}
                    className="form-input"
                    style={{ width:90, textAlign:'center' }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Comments</label>
          <textarea className="form-textarea" rows={2} value={comments}
            onChange={e => setComments(e.target.value)} placeholder="Optional comments…" />
        </div>
      </div>
    </Modal>
  )
}

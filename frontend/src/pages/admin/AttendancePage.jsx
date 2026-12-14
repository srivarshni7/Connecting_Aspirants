import React, { useState, useEffect, useCallback } from 'react'
import { Calendar, RefreshCw, Save, BarChart2 } from 'lucide-react'
import { attendanceService } from '../../services/attendanceService'
import { employeeService } from '../../services/employeeService'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../components/common/Toast'
import { formatDate } from '../../utils/formatters'

const STATUS_OPTIONS = [
  { value: 'present', label: 'Present', color: 'var(--color-success)' },
  { value: 'absent',  label: 'Absent',  color: 'var(--color-error)' },
  { value: 'late',    label: 'Late',    color: 'var(--color-warning)' },
]

export function AttendancePage() {
  const toast = useToast()
  const [tab, setTab] = useState('record')   // record | summary
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [employees, setEmployees] = useState([])
  const [records, setRecords] = useState({})       // { emp_id: { status, remarks } }
  const [existingRecords, setExistingRecords] = useState({})  // existing DB records
  const [summary, setSummary] = useState([])
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo,   setDateTo]   = useState('')
  const [saving,   setSaving]   = useState(false)
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    employeeService.list({ is_active: true, per_page: 100 })
      .then(res => {
        const emps = res.data.data?.items ?? []
        setEmployees(emps)
        // init records
        const init = {}
        emps.forEach(e => { init[e.id] = { status: '', remarks: '' } })
        setRecords(init)
      })
      .catch(() => toast.error('Failed to load employees'))
      .finally(() => setLoading(false))
  }, [])

  // Load existing attendance for selected date
  useEffect(() => {
    if (!date) return
    attendanceService.list({ date, per_page: 200 })
      .then(res => {
        const existing = {}
        ;(res.data.data?.items ?? []).forEach(r => { existing[r.employee_id] = r })
        setExistingRecords(existing)
        // Pre-fill statuses
        setRecords(prev => {
          const updated = { ...prev }
          Object.keys(updated).forEach(eid => {
            if (existing[eid]) {
              updated[eid] = { status: existing[eid].status, remarks: existing[eid].remarks || '' }
            } else {
              updated[eid] = { status: '', remarks: '' }
            }
          })
          return updated
        })
      })
      .catch(() => {})
  }, [date])

  async function handleSave() {
    const toCreate = []
    const toUpdate = []
    Object.entries(records).forEach(([empId, rec]) => {
      if (!rec.status) return
      const existing = existingRecords[empId]
      if (existing) {
        if (existing.status !== rec.status || existing.remarks !== rec.remarks) {
          toUpdate.push({ id: existing.id, ...rec })
        }
      } else {
        toCreate.push({ employee_id: parseInt(empId), attendance_date: date, ...rec })
      }
    })

    if (toCreate.length === 0 && toUpdate.length === 0) {
      toast.info('No changes to save.')
      return
    }

    setSaving(true)
    try {
      if (toCreate.length > 0) {
        await attendanceService.bulk(toCreate)
      }
      for (const r of toUpdate) {
        await attendanceService.update(r.id, { status: r.status, remarks: r.remarks })
      }
      toast.success(`Attendance saved for ${date}`)
      // Reload
      attendanceService.list({ date, per_page: 200 }).then(res => {
        const existing = {}
        ;(res.data.data?.items ?? []).forEach(r => { existing[r.employee_id] = r })
        setExistingRecords(existing)
      })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save attendance')
    } finally { setSaving(false) }
  }

  const loadSummary = useCallback(() => {
    attendanceService.summary({
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    })
      .then(res => setSummary(res.data.data ?? []))
      .catch(() => toast.error('Failed to load summary'))
  }, [dateFrom, dateTo])

  useEffect(() => { if (tab === 'summary') loadSummary() }, [tab, loadSummary])

  if (loading) return <div style={{ textAlign:'center', padding:'var(--space-16)' }}><div className="spinner spinner-lg" /></div>

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">Manually record and review employee attendance</p>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab-btn ${tab === 'record' ? 'active' : ''}`} onClick={() => setTab('record')}>
          <Calendar size={15} style={{ marginRight:6 }} />Daily Entry
        </button>
        <button className={`tab-btn ${tab === 'summary' ? 'active' : ''}`} onClick={() => setTab('summary')}>
          <BarChart2 size={15} style={{ marginRight:6 }} />Summary
        </button>
      </div>

      {tab === 'record' && (
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:'var(--space-4)', marginBottom:'var(--space-6)' }}>
            <div className="form-group" style={{ flex:'0 0 200px' }}>
              <label className="form-label">Date</label>
              <input className="form-input" type="date" value={date}
                onChange={e => setDate(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}
              style={{ marginTop:'var(--space-6)' }}>
              {saving ? <><div className="spinner spinner-sm" /> Saving…</> : <><Save size={16} /> Save Attendance</>}
            </button>
          </div>

          <div className="card" style={{ padding:0 }}>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Remarks</th>
                    <th>Recorded</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map(emp => {
                    const rec  = records[emp.id] || { status:'', remarks:'' }
                    const existing = existingRecords[emp.id]
                    return (
                      <tr key={emp.id}>
                        <td>
                          <div style={{ fontWeight:600, color:'var(--color-text-primary)' }}>{emp.full_name}</div>
                          <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)' }}>{emp.employee_code}</div>
                        </td>
                        <td>{emp.department?.name ?? '—'}</td>
                        <td>
                          <div style={{ display:'flex', gap:'var(--space-2)' }}>
                            {STATUS_OPTIONS.map(s => (
                              <button key={s.value}
                                className={`btn btn-sm ${rec.status === s.value ? 'btn-primary' : 'btn-ghost'}`}
                                style={rec.status === s.value ? { background: s.color, color:'#fff', borderColor: s.color } : {}}
                                onClick={() => setRecords(prev => ({
                                  ...prev,
                                  [emp.id]: { ...prev[emp.id], status: s.value }
                                }))}
                              >{s.label}</button>
                            ))}
                          </div>
                        </td>
                        <td>
                          <input className="form-input" value={rec.remarks}
                            onChange={e => setRecords(prev => ({
                              ...prev,
                              [emp.id]: { ...prev[emp.id], remarks: e.target.value }
                            }))}
                            placeholder="Remarks…"
                            style={{ maxWidth:200 }}
                          />
                        </td>
                        <td>
                          {existing
                            ? <StatusBadge status={existing.status} />
                            : <span style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)' }}>Not recorded</span>
                          }
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'summary' && (
        <div>
          <div style={{ display:'flex', gap:'var(--space-4)', marginBottom:'var(--space-6)', flexWrap:'wrap' }}>
            <div className="form-group">
              <label className="form-label">From</label>
              <input className="form-input" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">To</label>
              <input className="form-input" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
            <button className="btn btn-primary" style={{ marginTop:'var(--space-6)' }} onClick={loadSummary}>
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          <div className="card" style={{ padding:0 }}>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>ID</th>
                    <th>Present Days</th>
                    <th>Absent Days</th>
                    <th>Late Days</th>
                    <th>Total Recorded</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.length === 0 ? (
                    <tr><td colSpan={6}>
                      <div className="empty-state" style={{ padding:'var(--space-8)' }}>
                        <p className="empty-state-title">No attendance records found</p>
                        <p className="empty-state-desc">Select a date range and refresh.</p>
                      </div>
                    </td></tr>
                  ) : summary.map(s => (
                    <tr key={s.employee_id}>
                      <td><div style={{ fontWeight:600, color:'var(--color-text-primary)' }}>{s.employee_name}</div></td>
                      <td><code style={{ fontSize:'var(--text-xs)', color:'var(--color-primary-light)' }}>{s.employee_code}</code></td>
                      <td><span style={{ color:'var(--color-success)', fontWeight:600 }}>{s.present}</span></td>
                      <td><span style={{ color:'var(--color-error)', fontWeight:600 }}>{s.absent}</span></td>
                      <td><span style={{ color:'var(--color-warning)', fontWeight:600 }}>{s.late}</span></td>
                      <td><strong>{s.total}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

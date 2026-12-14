import React, { useState, useEffect, useCallback } from 'react'
import { Search, Eye, CheckCircle, XCircle, MessageSquare, RefreshCw } from 'lucide-react'
import { requestService } from '../../services/requestService'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { Pagination } from '../../components/common/Pagination'
import { useToast } from '../../components/common/Toast'
import { formatDate, formatCurrency, truncate } from '../../utils/formatters'
import { SERVICE_CATEGORIES } from '../../utils/constants'

const TABS = [
  { key: '',             label: 'All' },
  { key: 'new',          label: 'New' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'approved',     label: 'Approved' },
  { key: 'rejected',     label: 'Rejected' },
]

export function RequestsPage() {
  const toast = useToast()
  const [tab,     setTab]     = useState('')
  const [search,  setSearch]  = useState('')
  const [items,   setItems]   = useState([])
  const [total,   setTotal]   = useState(0)
  const [page,    setPage]    = useState(1)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)   // view modal
  const [rejectModal, setRejectModal] = useState(null)  // { id }
  const [rejectReason, setRejectReason] = useState('')
  const [noteModal, setNoteModal] = useState(null)
  const [noteText, setNoteText] = useState('')
  const [acting,  setActing]  = useState(false)
  const perPage = 20

  const load = useCallback(() => {
    setLoading(true)
    requestService.list({ status: tab || undefined, search: search || undefined, page, per_page: perPage })
      .then(res => {
        setItems(res.data.data?.items ?? [])
        setTotal(res.data.data?.total ?? 0)
      })
      .catch(() => toast.error('Failed to load requests'))
      .finally(() => setLoading(false))
  }, [tab, search, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [tab, search])

  async function handleStatus(id, status, extra = {}) {
    setActing(true)
    try {
      await requestService.updateStatus(id, status, extra)
      toast.success(`Request marked as ${status}`)
      load()
      setSelected(null)
      setRejectModal(null)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status')
    } finally { setActing(false) }
  }

  async function handleSaveNote() {
    setActing(true)
    try {
      await requestService.updateNotes(noteModal.id, noteText)
      toast.success('Notes saved')
      setNoteModal(null)
      load()
    } catch { toast.error('Failed to save notes') }
    finally { setActing(false) }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Project Requests</h1>
          <p className="page-subtitle">Review and manage incoming project requests</p>
        </div>
        <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {TABS.map(t => (
          <button
            key={t.key}
            className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >{t.label}</button>
        ))}
      </div>

      {/* Search + filter */}
      <div className="filter-bar">
        <div className="search-input-wrap" style={{ flex: 1 }}>
          <Search size={16} className="search-icon" />
          <input
            className="form-input"
            placeholder="Search by name, email or title…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Name</th>
                <th>Service</th>
                <th>Project Title</th>
                <th>Budget</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign:'center', padding:'var(--space-10)' }}>
                  <div className="spinner" />
                </td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={8}>
                  <div className="empty-state">
                    <div className="empty-state-icon"><Search size={28} /></div>
                    <p className="empty-state-title">No requests found</p>
                    <p className="empty-state-desc">Requests submitted from the website will appear here.</p>
                  </div>
                </td></tr>
              ) : items.map(r => (
                <tr key={r.id}>
                  <td><code style={{ fontSize:'var(--text-xs)', color:'var(--color-primary-light)' }}>{r.request_code}</code></td>
                  <td>
                    <div style={{ fontWeight:600, color:'var(--color-text-primary)' }}>{r.submitter_name}</div>
                    <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)' }}>{r.submitter_email}</div>
                  </td>
                  <td><span className="badge badge-draft">{r.service_category}</span></td>
                  <td>{truncate(r.project_title, 40)}</td>
                  <td>{r.expected_budget ? formatCurrency(r.expected_budget) : '—'}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>{formatDate(r.created_at)}</td>
                  <td>
                    <div style={{ display:'flex', gap:'var(--space-1)' }}>
                      <button className="btn btn-ghost btn-sm" title="View" onClick={() => setSelected(r)}>
                        <Eye size={15} />
                      </button>
                      {r.status === 'new' && (
                        <button className="btn btn-ghost btn-sm" title="Mark Under Review"
                          onClick={() => handleStatus(r.id, 'under_review')}>
                          <MessageSquare size={15} />
                        </button>
                      )}
                      {(r.status === 'new' || r.status === 'under_review') && (
                        <>
                          <button className="btn btn-ghost btn-sm" title="Approve" style={{ color:'var(--color-success)' }}
                            onClick={() => handleStatus(r.id, 'approved')}>
                            <CheckCircle size={15} />
                          </button>
                          <button className="btn btn-ghost btn-sm" title="Reject" style={{ color:'var(--color-error)' }}
                            onClick={() => { setRejectModal({ id: r.id }); setRejectReason('') }}>
                            <XCircle size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={Math.ceil(total/perPage)} total={total}
          perPage={perPage} onPageChange={setPage} />
      </div>

      {/* View modal */}
      {selected && (
        <Modal isOpen onClose={() => setSelected(null)} title="Request Details" size="lg"
          footer={
            <div style={{ display:'flex', gap:'var(--space-2)', justifyContent:'space-between', width:'100%' }}>
              <button className="btn btn-ghost" onClick={() => { setNoteModal(selected); setNoteText(selected.internal_notes || ''); setSelected(null) }}>
                Add Note
              </button>
              <div style={{ display:'flex', gap:'var(--space-2)' }}>
                {(selected.status === 'new' || selected.status === 'under_review') && (
                  <>
                    <button className="btn btn-success" onClick={() => handleStatus(selected.id, 'approved')} disabled={acting}>
                      {acting ? <div className="spinner spinner-sm" /> : <><CheckCircle size={15} /> Approve</>}
                    </button>
                    <button className="btn btn-danger" onClick={() => { setRejectModal({ id: selected.id }); setRejectReason(''); setSelected(null) }}>
                      Reject
                    </button>
                  </>
                )}
                <button className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
              </div>
            </div>
          }
        >
          <RequestDetailView r={selected} />
        </Modal>
      )}

      {/* Reject modal */}
      {rejectModal && (
        <Modal isOpen onClose={() => setRejectModal(null)} title="Reject Request"
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setRejectModal(null)}>Cancel</button>
              <button className="btn btn-danger" disabled={acting}
                onClick={() => handleStatus(rejectModal.id, 'rejected', { rejection_reason: rejectReason })}>
                {acting ? <div className="spinner spinner-sm" /> : 'Confirm Rejection'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Reason for rejection (optional)</label>
            <textarea className="form-textarea" rows={4} value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="Explain why this request is being rejected…" />
          </div>
        </Modal>
      )}

      {/* Note modal */}
      {noteModal && (
        <Modal isOpen onClose={() => setNoteModal(null)} title="Internal Notes"
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setNoteModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveNote} disabled={acting}>Save</button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Internal Notes (not visible to client)</label>
            <textarea className="form-textarea" rows={6} value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="Internal notes about this request…" />
          </div>
        </Modal>
      )}
    </div>
  )
}

function RequestDetailView({ r }) {
  const rows = [
    ['Request Code', r.request_code],
    ['Name', r.submitter_name],
    ['Company', r.submitter_company || '—'],
    ['Email', r.submitter_email],
    ['Phone', r.submitter_phone || '—'],
    ['Service Category', r.service_category],
    ['Expected Budget', r.expected_budget ? formatCurrency(r.expected_budget) : '—'],
    ['Expected Timeline', r.expected_timeline || '—'],
    ['Status', <StatusBadge status={r.status} />],
    ['Submitted', formatDate(r.created_at)],
  ]
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-5)' }}>
      <div className="grid-2" style={{ gap:'var(--space-3)' }}>
        {rows.map(([label, value]) => (
          <div key={label}>
            <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:2 }}>{label}</div>
            <div style={{ fontSize:'var(--text-sm)', color:'var(--color-text-primary)' }}>{value}</div>
          </div>
        ))}
      </div>
      <div>
        <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Project Title</div>
        <div style={{ fontWeight:600, color:'var(--color-text-primary)' }}>{r.project_title}</div>
      </div>
      <div>
        <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Description</div>
        <p style={{ fontSize:'var(--text-sm)', lineHeight:'var(--lh-relaxed)' }}>{r.project_description}</p>
      </div>
      {r.requirements && (
        <div>
          <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Requirements</div>
          <p style={{ fontSize:'var(--text-sm)', lineHeight:'var(--lh-relaxed)' }}>{r.requirements}</p>
        </div>
      )}
      {r.internal_notes && (
        <div style={{ background:'var(--color-warning-bg)', borderRadius:'var(--radius-md)', padding:'var(--space-3)' }}>
          <div style={{ fontSize:'var(--text-xs)', color:'var(--color-warning)', marginBottom:4 }}>Internal Notes</div>
          <p style={{ fontSize:'var(--text-sm)', color:'var(--color-text-primary)' }}>{r.internal_notes}</p>
        </div>
      )}
      {r.rejection_reason && (
        <div style={{ background:'var(--color-error-bg)', borderRadius:'var(--radius-md)', padding:'var(--space-3)' }}>
          <div style={{ fontSize:'var(--text-xs)', color:'var(--color-error)', marginBottom:4 }}>Rejection Reason</div>
          <p style={{ fontSize:'var(--text-sm)', color:'var(--color-text-primary)' }}>{r.rejection_reason}</p>
        </div>
      )}
    </div>
  )
}

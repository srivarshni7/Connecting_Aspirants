import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Plus, Search, Eye, Send, CheckCircle, XCircle, RefreshCw,
  Download, Trash2, AlertTriangle, Mail, RotateCcw, FileText,
} from 'lucide-react'
import api, { getAccessToken } from '../../services/api'
import { quotationService } from '../../services/quotationService'
import { requestService }   from '../../services/requestService'
import { StatusBadge }  from '../../components/common/StatusBadge'
import { Modal }        from '../../components/common/Modal'
import { Pagination }   from '../../components/common/Pagination'
import { useToast }     from '../../components/common/Toast'
import { formatDate, formatCurrency } from '../../utils/formatters'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

const TABS = [
  { key: '',         label: 'All' },
  { key: 'draft',    label: 'Draft' },
  { key: 'sent',     label: 'Sent' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'rejected', label: 'Rejected' },
]

/* ── helpers ───────────────────────────────────────────────────────── */
function emptyLine() {
  return { description: '', unit_price: '', quantity: 1, is_taxable: true }
}

function calcTotals(lines, serviceCharge, taxRate) {
  const linesSum    = lines.reduce((s, l) => s + (parseFloat(l.unit_price) || 0) * (parseInt(l.quantity) || 1), 0)
  const taxableSum  = lines.filter(l => l.is_taxable).reduce((s, l) => s + (parseFloat(l.unit_price) || 0) * (parseInt(l.quantity) || 1), 0)
  const svcChg      = parseFloat(serviceCharge) || 0
  const taxAmt      = Math.round(taxableSum * (parseFloat(taxRate) || 0) / 100 * 100) / 100
  const total       = linesSum + svcChg + taxAmt
  return { linesSum, taxableSum, svcChg, taxAmt, total }
}

/* ── Line-item editor ───────────────────────────────────────────────── */
function LineItemsEditor({ lines, onChange, taxRate, serviceCharge, onServiceChargeChange }) {
  const { linesSum, taxAmt, svcChg, total } = calcTotals(lines, serviceCharge, taxRate)

  function updateLine(idx, field, val) {
    const updated = lines.map((l, i) => i === idx ? { ...l, [field]: val } : l)
    onChange(updated)
  }
  function addLine() { onChange([...lines, emptyLine()]) }
  function removeLine(idx) { onChange(lines.filter((_, i) => i !== idx)) }

  return (
    <div>
      {/* Header */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 100px 70px 80px 36px',
        gap: 'var(--space-2)',
        padding: '8px 10px',
        background: '#1565C0',
        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
      }}>
        {['Description', 'Unit Price (₹)', 'Qty', 'GST?', ''].map(h => (
          <div key={h} style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: '#fff' }}>{h}</div>
        ))}
      </div>

      {/* Rows */}
      {lines.map((line, idx) => (
        <div key={idx} style={{
          display: 'grid',
          gridTemplateColumns: '1fr 100px 70px 80px 36px',
          gap: 'var(--space-2)',
          padding: '6px 10px',
          background: idx % 2 === 0 ? 'var(--color-surface-raised)' : 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border-subtle)',
          alignItems: 'center',
        }}>
          <input
            className="form-input"
            style={{ fontSize: 'var(--text-sm)', padding: '4px 8px' }}
            placeholder="e.g. Website Design & Development"
            value={line.description}
            onChange={e => updateLine(idx, 'description', e.target.value)}
          />
          <input
            className="form-input"
            type="number" min="0" step="0.01"
            style={{ fontSize: 'var(--text-sm)', padding: '4px 8px', textAlign: 'right' }}
            value={line.unit_price}
            onChange={e => updateLine(idx, 'unit_price', e.target.value)}
          />
          <input
            className="form-input"
            type="number" min="1"
            style={{ fontSize: 'var(--text-sm)', padding: '4px 8px', textAlign: 'center' }}
            value={line.quantity}
            onChange={e => updateLine(idx, 'quantity', e.target.value)}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <input
              type="checkbox"
              checked={!!line.is_taxable}
              onChange={e => updateLine(idx, 'is_taxable', e.target.checked)}
              id={`taxable-${idx}`}
              style={{ accentColor: '#1565C0', width: 16, height: 16 }}
            />
            <label htmlFor={`taxable-${idx}`} style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
              {line.is_taxable ? 'Yes' : 'No'}
            </label>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ padding: '4px', color: 'var(--color-error)' }}
            onClick={() => removeLine(idx)}
            disabled={lines.length <= 1}
          ><Trash2 size={14} /></button>
        </div>
      ))}

      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ marginTop: 'var(--space-2)', gap: 'var(--space-2)' }}
        onClick={addLine}
      ><Plus size={14} /> Add line</button>

      {/* Totals */}
      <div style={{
        marginTop: 'var(--space-4)',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
      }}>
        {[
          ['Subtotal (services)', formatCurrency(linesSum)],
          ['Service Charge', null],  // editable
          [`GST @ ${taxRate || 0}% (on taxable items)`, formatCurrency(taxAmt)],
        ].map(([label, val], i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '8px 14px',
            borderBottom: '1px solid var(--color-border-subtle)',
            background: i % 2 === 0 ? 'var(--color-surface-raised)' : 'var(--color-surface)',
          }}>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>{label}</span>
            {val ? (
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-text-primary)' }}>{val}</span>
            ) : (
              <input
                className="form-input"
                type="number" min="0"
                value={serviceCharge}
                onChange={e => onServiceChargeChange(e.target.value)}
                style={{ width: 110, textAlign: 'right', fontSize: 'var(--text-sm)', padding: '3px 8px' }}
                placeholder="0"
              />
            )}
          </div>
        ))}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 14px',
          background: '#E8EAF6',
          borderTop: '2px solid #1565C0',
        }}>
          <span style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>Total Amount Payable</span>
          <span style={{ fontWeight: 700, fontSize: 'var(--text-lg)', color: '#1565C0' }}>
            {formatCurrency(total)}
          </span>
        </div>
      </div>

      {/* Service charge conflict note */}
      <div className="alert alert-warning" style={{ marginTop: 'var(--space-3)', fontSize: 'var(--text-xs)' }}>
        <AlertTriangle size={14} style={{ flexShrink: 0 }} />
        <span>
          <strong>Note:</strong> The reference document shows ₹6,000 service charge in the table but
          ₹1,000 in the terms. Enter the correct confirmed amount above before sending.
        </span>
      </div>
    </div>
  )
}

/* ── Main page ─────────────────────────────────────────────────────── */
export function QuotationsPage() {
  const toast   = useToast()
  const [tab,     setTab]   = useState('')
  const [items,   setItems] = useState([])
  const [total,   setTotal] = useState(0)
  const [page,    setPage]  = useState(1)
  const [loading, setLoading] = useState(true)
  const [acting,  setActing]  = useState(false)
  const [createModal,   setCreateModal]   = useState(false)
  const [viewModal,     setViewModal]     = useState(null)
  const [responseModal, setResponseModal] = useState(null)
  const perPage = 20

  const load = useCallback(() => {
    setLoading(true)
    quotationService.list({ status: tab || undefined, page, per_page: perPage })
      .then(res => {
        setItems(res.data.data?.items ?? [])
        setTotal(res.data.data?.total ?? 0)
      })
      .catch(() => toast.error('Failed to load quotations'))
      .finally(() => setLoading(false))
  }, [tab, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [tab])

  async function handleSend(id) {
    setActing(true)
    try {
      const res = await quotationService.send(id)
      const msg = res.data.message || 'Quotation sent'
      toast.success(msg)
      load()
      setViewModal(null)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send quotation')
    } finally { setActing(false) }
  }

  async function handleResend(id) {
    setActing(true)
    try {
      const res = await api.post(`/quotations/${id}/resend`)
      toast.success(res.data.message || 'Quotation resent')
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend')
    } finally { setActing(false) }
  }

  // PDF download using access token from API module
  function downloadPdf(qt) {
    const token = getAccessToken()
    const url   = `${API_BASE}/quotations/${qt.id}/pdf`
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => { if (!r.ok) throw new Error(); return r.blob() })
      .then(blob => {
        const a = document.createElement('a')
        a.href  = URL.createObjectURL(blob)
        a.download = `Quotation_${qt.quotation_number}.pdf`
        a.click()
        URL.revokeObjectURL(a.href)
        toast.success('PDF downloaded')
      })
      .catch(() => toast.error('PDF download failed'))
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quotations</h1>
          <p className="page-subtitle">Create, send and manage client quotations</p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
          <button className="btn btn-primary" onClick={() => setCreateModal(true)}>
            <Plus size={16} /> New Quotation
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {TABS.map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Quotation #</th>
                <th>Client</th>
                <th>Project</th>
                <th>Total (incl. tax)</th>
                <th>Dated</th>
                <th>Valid Until</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
                  <div className="spinner" /></td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={8}>
                  <div className="empty-state">
                    <div className="empty-state-icon"><FileText size={28} /></div>
                    <p className="empty-state-title">No quotations yet</p>
                    <p className="empty-state-desc">Create a quotation from an approved project request.</p>
                  </div>
                </td></tr>
              ) : items.map(q => (
                <tr key={q.id}>
                  <td>
                    <code style={{ fontSize: 'var(--text-xs)', color: 'var(--color-primary-light)' }}>
                      {q.quotation_number}
                    </code>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                      {q.client?.company_name || q.client?.full_name || '—'}
                    </div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      {q.client?.email || ''}
                    </div>
                  </td>
                  <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {q.project_title}
                  </td>
                  <td style={{ fontWeight: 600 }}>{formatCurrency(q.total_amount)}</td>
                  <td>{formatDate(q.quotation_date)}</td>
                  <td>{formatDate(q.validity_date)}</td>
                  <td><StatusBadge status={q.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
                      <button className="btn btn-ghost btn-sm" title="View details"
                        onClick={() => setViewModal(q)}>
                        <Eye size={15} />
                      </button>
                      <button className="btn btn-ghost btn-sm" title="Download PDF"
                        onClick={() => downloadPdf(q)}>
                        <Download size={15} />
                      </button>
                      {(q.status === 'draft') && (
                        <button className="btn btn-ghost btn-sm" title="Send to client"
                          style={{ color: 'var(--color-primary-light)' }}
                          onClick={() => handleSend(q.id)} disabled={acting}>
                          <Send size={15} />
                        </button>
                      )}
                      {q.status === 'sent' && (
                        <>
                          <button className="btn btn-ghost btn-sm" title="Resend"
                            style={{ color: 'var(--color-info)' }}
                            onClick={() => handleResend(q.id)} disabled={acting}>
                            <RotateCcw size={15} />
                          </button>
                          <button className="btn btn-ghost btn-sm" title="Record response"
                            style={{ color: 'var(--color-warning)' }}
                            onClick={() => setResponseModal(q)}>
                            <CheckCircle size={15} />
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
        <Pagination page={page} totalPages={Math.ceil(total / perPage)}
          total={total} perPage={perPage} onPageChange={setPage} />
      </div>

      {/* Modals */}
      {createModal && (
        <CreateQuotationModal
          onClose={() => setCreateModal(false)}
          onCreated={() => { setCreateModal(false); load() }}
          toast={toast}
        />
      )}

      {viewModal && (
        <QuotationViewModal
          quotation={viewModal}
          onClose={() => setViewModal(null)}
          onSend={handleSend}
          onResend={handleResend}
          onDownload={downloadPdf}
          onRecordResponse={() => { setResponseModal(viewModal); setViewModal(null) }}
          acting={acting}
        />
      )}

      {responseModal && (
        <RecordResponseModal
          quotation={responseModal}
          onClose={() => setResponseModal(null)}
          onDone={() => { setResponseModal(null); load() }}
          toast={toast}
        />
      )}
    </div>
  )
}

/* ── Create Quotation Modal ──────────────────────────────────────────── */
function CreateQuotationModal({ onClose, onCreated, toast }) {
  const [approvedRequests, setApprovedRequests] = useState([])
  const [fetchingReqs,     setFetchingReqs]     = useState(true)
  const [loading,          setLoading]          = useState(false)
  const [settings,         setSettings]         = useState({})

  const [form, setForm] = useState({
    request_id:          '',
    project_title:       '',
    project_description: '',
    scope_of_work:       '',
    tax_rate:            '18',
    service_charge:      '0',
    package_duration:    '1 Month',
    prepared_by_name:    '',
    prepared_by_title:   'Project Co-ordinator',
    terms_and_conditions:'',
    payment_terms:       '',
    quotation_date:      new Date().toISOString().split('T')[0],
    validity_date:       new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
  })
  const [lines, setLines] = useState([emptyLine()])

  useEffect(() => {
    requestService.list({ status: 'approved', per_page: 100 })
      .then(res => setApprovedRequests(res.data.data?.items ?? []))
      .catch(() => toast.error('Failed to load approved requests'))
      .finally(() => setFetchingReqs(false))

    api.get('/settings').then(res => {
      const s = res.data.data ?? {}
      setSettings(s)
      setForm(f => ({
        ...f,
        tax_rate:          s.default_tax_rate         || '18',
        prepared_by_name:  s.default_prepared_by      || '',
        prepared_by_title: s.default_prepared_by_title || 'Project Co-ordinator',
        package_duration:  s.default_package_duration  || '1 Month',
        terms_and_conditions: s.default_quotation_terms || '',
      }))
    }).catch(() => {})
  }, [])

  function handleSelectRequest(e) {
    const reqId = e.target.value
    const req   = approvedRequests.find(r => String(r.id) === reqId)
    setForm(f => ({
      ...f,
      request_id:          reqId,
      project_title:       req?.project_title        || '',
      project_description: req?.project_description  || '',
    }))
    // Pre-populate one line with the project title
    if (req) {
      setLines([{ description: req.project_title || '', unit_price: '', quantity: 1, is_taxable: true }])
    }
  }

  const sf = k => ({ value: form[k], onChange: e => setForm(f => ({ ...f, [k]: e.target.value })) })

  async function handleSubmit() {
    if (!form.request_id) { toast.error('Select an approved project request.'); return }
    if (!lines.some(l => l.description.trim())) { toast.error('Add at least one service line.'); return }

    setLoading(true)
    try {
      await quotationService.create({
        ...form,
        tax_rate:       parseFloat(form.tax_rate) || 0,
        service_charge: parseFloat(form.service_charge) || 0,
        line_items: lines.map((l, i) => ({
          description: l.description,
          unit_price:  parseFloat(l.unit_price) || 0,
          quantity:    parseInt(l.quantity) || 1,
          is_taxable:  !!l.is_taxable,
        })).filter(l => l.description),
      })
      toast.success('Quotation created as Draft')
      onCreated()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create quotation')
    } finally { setLoading(false) }
  }

  const { total } = calcTotals(lines, form.service_charge, form.tax_rate)

  return (
    <Modal isOpen onClose={onClose} title="New Quotation" size="xl"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? <><div className="spinner spinner-sm" /> Creating…</> : 'Save as Draft'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>

        {/* Request selection */}
        <div className="form-group">
          <label className="form-label">Approved Request <span className="required">*</span></label>
          {fetchingReqs ? <div className="spinner spinner-sm" /> : (
            <select className="form-select" value={form.request_id} onChange={handleSelectRequest}>
              <option value="">Select approved request…</option>
              {approvedRequests.map(r => (
                <option key={r.id} value={r.id}>
                  {r.request_code} — {r.project_title} ({r.submitter_name})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Project Title</label>
            <input className="form-input" {...sf('project_title')} placeholder="Project title" />
          </div>
          <div className="form-group">
            <label className="form-label">Package Duration</label>
            <input className="form-input" {...sf('package_duration')} placeholder="e.g. 3 Months" />
          </div>
        </div>

        {/* Line items */}
        <div>
          <div className="form-label" style={{ marginBottom: 'var(--space-2)' }}>
            Services &amp; Pricing <span className="required">*</span>
          </div>
          <LineItemsEditor
            lines={lines}
            onChange={setLines}
            taxRate={form.tax_rate}
            serviceCharge={form.service_charge}
            onServiceChargeChange={v => setForm(f => ({ ...f, service_charge: v }))}
          />
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">GST / Tax Rate (%)</label>
            <input className="form-input" type="number" min="0" max="100" step="0.01"
              {...sf('tax_rate')} />
            <span className="form-hint">Applied to checked "GST?" items only</span>
          </div>
          <div className="form-group">
            <label className="form-label">Payment Terms</label>
            <input className="form-input" {...sf('payment_terms')}
              placeholder="e.g. 50% advance, 50% on delivery" />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Prepared By</label>
            <input className="form-input" {...sf('prepared_by_name')} placeholder="e.g. RITHIKA" />
          </div>
          <div className="form-group">
            <label className="form-label">Title</label>
            <input className="form-input" {...sf('prepared_by_title')} placeholder="e.g. Project Co-ordinator" />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Quotation Date</label>
            <input className="form-input" type="date" {...sf('quotation_date')} />
          </div>
          <div className="form-group">
            <label className="form-label">Valid Until</label>
            <input className="form-input" type="date" {...sf('validity_date')} />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Scope of Work</label>
          <textarea className="form-textarea" {...sf('scope_of_work')} rows={3}
            placeholder="Describe scope, deliverables and timelines…" />
        </div>

        <div className="form-group">
          <label className="form-label">Terms &amp; Conditions</label>
          <textarea className="form-textarea" {...sf('terms_and_conditions')} rows={5}
            placeholder="GST applicability, domain charges, additional work policy…" />
        </div>
      </div>
    </Modal>
  )
}

/* ── Quotation View Modal ──────────────────────────────────────────── */
function QuotationViewModal({ quotation: initialQ, onClose, onSend, onResend, onDownload, onRecordResponse, acting }) {
  const [q, setQ] = useState(initialQ)

  // Reload full detail with line items
  useEffect(() => {
    quotationService.get(initialQ.id)
      .then(res => setQ(res.data.data))
      .catch(() => {})
  }, [initialQ.id])

  const lines = q.line_items || []
  const { total } = calcTotals(lines, q.service_charge, q.tax_rate)

  return (
    <Modal isOpen onClose={onClose} title={`Quotation — ${q.quotation_number}`} size="lg"
      footer={
        <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'space-between', width: '100%' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => onDownload(q)}>
            <Download size={15} /> PDF
          </button>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {q.status === 'draft' && (
              <button className="btn btn-primary" onClick={() => onSend(q.id)} disabled={acting}>
                {acting ? <div className="spinner spinner-sm" /> : <><Send size={15} /> Send to Client</>}
              </button>
            )}
            {q.status === 'sent' && (
              <>
                <button className="btn btn-ghost btn-sm" onClick={() => onResend(q.id)} disabled={acting}>
                  <RotateCcw size={14} /> Resend
                </button>
                <button className="btn btn-primary" onClick={onRecordResponse}>
                  <CheckCircle size={15} /> Record Response
                </button>
              </>
            )}
            <button className="btn btn-ghost" onClick={onClose}>Close</button>
          </div>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        {/* Meta */}
        <div className="grid-2" style={{ gap: 'var(--space-3)' }}>
          {[
            ['Quotation #',  q.quotation_number],
            ['Status',       <StatusBadge status={q.status} />],
            ['Client',       q.client?.company_name || q.client?.full_name || '—'],
            ['Email',        q.client?.email || '—'],
            ['Date',         formatDate(q.quotation_date)],
            ['Valid Until',  formatDate(q.validity_date)],
            ['Duration',     q.package_duration || '—'],
            ['Prepared By',  q.prepared_by_name ? `${q.prepared_by_name} (${q.prepared_by_title})` : '—'],
          ].map(([label, val]) => (
            <div key={label}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 2 }}>{label}</div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>{val}</div>
            </div>
          ))}
        </div>

        {/* Line items table */}
        {lines.length > 0 && (
          <div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 8 }}>Services</div>
            <div className="table-wrapper" style={{ borderRadius: 'var(--radius-md)' }}>
              <table className="table" style={{ fontSize: 'var(--text-sm)' }}>
                <thead style={{ background: '#1565C0' }}>
                  <tr>
                    <th style={{ color: '#fff', background: '#1565C0' }}>Description</th>
                    <th style={{ color: '#fff', background: '#1565C0', textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((li, i) => (
                    <tr key={i}>
                      <td style={{ background: i % 2 === 0 ? 'var(--color-surface-raised)' : 'var(--color-surface)' }}>
                        {li.description}
                        {li.is_taxable && (
                          <span style={{ fontSize: 10, color: 'var(--color-info)', marginLeft: 6 }}>
                            [GST applicable]
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', background: i % 2 === 0 ? 'var(--color-surface-raised)' : 'var(--color-surface)' }}>
                        {formatCurrency(li.line_total)}
                      </td>
                    </tr>
                  ))}
                  {parseFloat(q.service_charge) > 0 && (
                    <tr>
                      <td>Service Charge</td>
                      <td style={{ textAlign: 'right' }}>{formatCurrency(q.service_charge)}</td>
                    </tr>
                  )}
                  {q.tax_amount > 0 && (
                    <tr>
                      <td style={{ fontStyle: 'italic', color: 'var(--color-text-muted)' }}>
                        GST @ {q.tax_rate}%
                      </td>
                      <td style={{ textAlign: 'right' }}>{formatCurrency(q.tax_amount)}</td>
                    </tr>
                  )}
                  <tr style={{ background: '#E8EAF6', borderTop: '2px solid #1565C0' }}>
                    <td style={{ fontWeight: 700 }}>Total Amount Payable</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#1565C0', fontSize: 'var(--text-base)' }}>
                      {formatCurrency(q.total_amount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {q.payment_terms && (
          <div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 4 }}>Payment Terms</div>
            <p style={{ fontSize: 'var(--text-sm)' }}>{q.payment_terms}</p>
          </div>
        )}

        {q.sent_at && (
          <div className="alert alert-info" style={{ fontSize: 'var(--text-xs)' }}>
            <Mail size={14} /> Sent on {formatDate(q.sent_at)}
          </div>
        )}

        {q.response_notes && (
          <div className="alert alert-success" style={{ fontSize: 'var(--text-xs)' }}>
            <CheckCircle size={14} /> Client response: {q.response_notes}
          </div>
        )}
      </div>
    </Modal>
  )
}

/* ── Record Response Modal ───────────────────────────────────────────── */
function RecordResponseModal({ quotation, onClose, onDone, toast }) {
  const [response,     setResponse]     = useState('')
  const [responseDate, setResponseDate] = useState(new Date().toISOString().split('T')[0])
  const [notes,        setNotes]        = useState('')
  const [loading,      setLoading]      = useState(false)

  async function handleSubmit() {
    if (!response) { toast.error('Select accepted or rejected.'); return }
    setLoading(true)
    try {
      await quotationService.respond(quotation.id, { response, response_date: responseDate, notes })
      toast.success(
        response === 'accepted'
          ? 'Quotation accepted — project and invoice created automatically!'
          : 'Quotation marked as rejected.'
      )
      onDone()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record response')
    } finally { setLoading(false) }
  }

  return (
    <Modal isOpen onClose={onClose} title="Record Client Response"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? <><div className="spinner spinner-sm" /> Saving…</> : 'Record Response'}
          </button>
        </>
      }
    >
      <div className="alert alert-info" style={{ marginBottom: 'var(--space-5)' }}>
        Record the response received from <strong>{quotation.client?.full_name || 'the client'}</strong> for
        quotation <strong>{quotation.quotation_number}</strong>.
        Accepting will automatically create a project and invoice.
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="form-group">
          <label className="form-label">Client Response <span className="required">*</span></label>
          <select className="form-select" value={response} onChange={e => setResponse(e.target.value)}>
            <option value="">Select response…</option>
            <option value="accepted">✅ Accepted</option>
            <option value="rejected">❌ Rejected</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Response Date</label>
          <input className="form-input" type="date" value={responseDate}
            onChange={e => setResponseDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Notes (optional)</label>
          <textarea className="form-textarea" rows={3} value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="e.g. Client confirmed via email on DD/MM/YYYY…" />
        </div>
      </div>
    </Modal>
  )
}

import React, { useState, useEffect, useCallback } from 'react'
import { Search, Eye, DollarSign, RefreshCw } from 'lucide-react'
import { invoiceService } from '../../services/invoiceService'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { Pagination } from '../../components/common/Pagination'
import { useToast } from '../../components/common/Toast'
import { formatDate, formatCurrency } from '../../utils/formatters'

const TABS = [
  { key: '',               label: 'All' },
  { key: 'unpaid',         label: 'Unpaid' },
  { key: 'partially_paid', label: 'Partial' },
  { key: 'paid',           label: 'Paid' },
  { key: 'overdue',        label: 'Overdue' },
]

export function InvoicesPage() {
  const toast = useToast()
  const [tab,        setTab]        = useState('')
  const [items,      setItems]      = useState([])
  const [total,      setTotal]      = useState(0)
  const [page,       setPage]       = useState(1)
  const [loading,    setLoading]    = useState(true)
  const [viewModal,  setViewModal]  = useState(null)
  const [payModal,   setPayModal]   = useState(null)
  const perPage = 20

  const load = useCallback(() => {
    setLoading(true)
    invoiceService.list({ payment_status: tab || undefined, page, per_page: perPage })
      .then(res => { setItems(res.data.data?.items ?? []); setTotal(res.data.data?.total ?? 0) })
      .catch(() => toast.error('Failed to load invoices'))
      .finally(() => setLoading(false))
  }, [tab, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [tab])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">Track payments and manage client invoices</p>
        </div>
        <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
      </div>

      <div className="tabs">
        {TABS.map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      <div className="card" style={{ padding:0 }}>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Client</th>
                <th>Project</th>
                <th>Amount</th>
                <th>Paid</th>
                <th>Invoice Date</th>
                <th>Due Date</th>
                <th>Status</th>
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
                    <div className="empty-state-icon"><DollarSign size={28} /></div>
                    <p className="empty-state-title">No invoices yet</p>
                    <p className="empty-state-desc">Invoices are created when a quotation is accepted.</p>
                  </div>
                </td></tr>
              ) : items.map(inv => (
                <tr key={inv.id}>
                  <td><code style={{ fontSize:'var(--text-xs)', color:'var(--color-primary-light)' }}>{inv.invoice_number}</code></td>
                  <td>{inv.client_id}</td>
                  <td>{inv.project_id}</td>
                  <td style={{ fontWeight:600 }}>{formatCurrency(inv.total_amount)}</td>
                  <td style={{ color: inv.amount_paid > 0 ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
                    {formatCurrency(inv.amount_paid)}
                  </td>
                  <td>{formatDate(inv.invoice_date)}</td>
                  <td>{formatDate(inv.due_date)}</td>
                  <td><StatusBadge status={inv.payment_status} /></td>
                  <td>
                    <div style={{ display:'flex', gap:'var(--space-1)' }}>
                      <button className="btn btn-ghost btn-sm" title="View" onClick={() => setViewModal(inv)}>
                        <Eye size={15} />
                      </button>
                      {inv.payment_status !== 'paid' && (
                        <button className="btn btn-ghost btn-sm" title="Record payment"
                          style={{ color:'var(--color-success)' }}
                          onClick={() => setPayModal(inv)}>
                          <DollarSign size={15} />
                        </button>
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

      {viewModal && (
        <Modal isOpen onClose={() => setViewModal(null)} title="Invoice Details"
          footer={<button className="btn btn-ghost" onClick={() => setViewModal(null)}>Close</button>}
        >
          <InvoiceDetailView inv={viewModal} />
        </Modal>
      )}

      {payModal && (
        <RecordPaymentModal invoice={payModal} toast={toast}
          onClose={() => setPayModal(null)} onDone={() => { setPayModal(null); load() }} />
      )}
    </div>
  )
}

function InvoiceDetailView({ inv }) {
  const rows = [
    ['Invoice #', inv.invoice_number],
    ['Invoice Date', formatDate(inv.invoice_date)],
    ['Due Date', formatDate(inv.due_date)],
    ['Base Amount', formatCurrency(inv.amount)],
    ['Tax', `${inv.tax_rate}% = ${formatCurrency(inv.tax_amount)}`],
    ['Total', formatCurrency(inv.total_amount)],
    ['Paid So Far', formatCurrency(inv.amount_paid)],
    ['Balance', formatCurrency(inv.total_amount - inv.amount_paid)],
    ['Status', <StatusBadge status={inv.payment_status} />],
  ]
  return (
    <div className="grid-2" style={{ gap:'var(--space-3)' }}>
      {rows.map(([label, val]) => (
        <div key={label}>
          <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:2 }}>{label}</div>
          <div style={{ fontSize:'var(--text-sm)', color:'var(--color-text-primary)', fontWeight: label === 'Total' ? 700 : 400 }}>{val}</div>
        </div>
      ))}
    </div>
  )
}

function RecordPaymentModal({ invoice, onClose, onDone, toast }) {
  const [amount,   setAmount]   = useState('')
  const [date,     setDate]     = useState(new Date().toISOString().split('T')[0])
  const [method,   setMethod]   = useState('')
  const [ref,      setRef]      = useState('')
  const [notes,    setNotes]    = useState('')
  const [loading,  setLoading]  = useState(false)

  const balance = (parseFloat(invoice.total_amount) - parseFloat(invoice.amount_paid)).toFixed(2)

  async function handleSubmit() {
    if (!amount || parseFloat(amount) <= 0) { toast.error('Enter a valid amount'); return }
    setLoading(true)
    try {
      await invoiceService.pay({
        invoice_id: invoice.id,
        amount_paid: parseFloat(amount),
        payment_date: date,
        payment_method: method || null,
        reference_number: ref || null,
        notes: notes || null,
      })
      toast.success('Payment recorded')
      onDone()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payment')
    } finally { setLoading(false) }
  }

  return (
    <Modal isOpen onClose={onClose} title="Record Payment"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-success" onClick={handleSubmit} disabled={loading}>
            {loading ? <div className="spinner spinner-sm" /> : 'Record Payment'}
          </button>
        </>
      }
    >
      <div className="alert alert-info" style={{ marginBottom:'var(--space-4)' }}>
        Balance due: <strong>{formatCurrency(balance)}</strong>
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-4)' }}>
        <div className="form-group">
          <label className="form-label">Amount Paid (₹) <span className="required">*</span></label>
          <input className="form-input" type="number" min="0.01" step="0.01"
            value={amount} onChange={e => setAmount(e.target.value)} placeholder={balance} />
        </div>
        <div className="form-group">
          <label className="form-label">Payment Date</label>
          <input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Method</label>
            <select className="form-select" value={method} onChange={e => setMethod(e.target.value)}>
              <option value="">Select…</option>
              {['Bank Transfer','UPI','Cash','Cheque','Card','Other'].map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Reference #</label>
            <input className="form-input" value={ref} onChange={e => setRef(e.target.value)}
              placeholder="Transaction ID" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Notes</label>
          <textarea className="form-textarea" rows={2} value={notes}
            onChange={e => setNotes(e.target.value)} placeholder="Optional notes…" />
        </div>
      </div>
    </Modal>
  )
}

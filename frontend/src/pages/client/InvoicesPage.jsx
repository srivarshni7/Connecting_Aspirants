import React, { useState, useEffect } from 'react'
import { RefreshCw } from 'lucide-react'
import api from '../../services/api'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { useToast } from '../../components/common/Toast'
import { formatDate, formatCurrency } from '../../utils/formatters'

export function ClientInvoicesPage() {
  const toast = useToast()
  const [invoices, setInvoices] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [viewModal,setViewModal]= useState(null)

  const load = () => {
    setLoading(true)
    api.get('/invoices/my')
      .then(res => setInvoices(res.data.data ?? []))
      .catch(() => toast.error('Failed to load invoices'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  if (loading) return <div style={{ textAlign:'center', padding:'var(--space-16)' }}><div className="spinner spinner-lg" /></div>

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Invoices</h1>
          <p className="page-subtitle">View and track your invoices</p>
        </div>
        <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
      </div>

      {invoices.length === 0 ? (
        <div className="card"><div className="empty-state">
          <p className="empty-state-title">No invoices yet</p>
          <p className="empty-state-desc">Invoices will appear here once a project begins.</p>
        </div></div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-3)' }}>
          {invoices.map(inv => (
            <div key={inv.id} className="card" style={{ cursor:'pointer' }} onClick={() => setViewModal(inv)}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div>
                  <code style={{ fontSize:'var(--text-xs)', color:'var(--color-primary-light)' }}>{inv.invoice_number}</code>
                  <div style={{ fontSize:'var(--text-sm)', color:'var(--color-text-muted)', margin:'var(--space-1) 0' }}>
                    Invoice Date: {formatDate(inv.invoice_date)}
                  </div>
                  <div style={{ fontSize:'var(--text-sm)', color:'var(--color-text-muted)' }}>
                    Due: {formatDate(inv.due_date)}
                  </div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={{ fontSize:'var(--text-xl)', fontWeight:700, color:'var(--color-text-primary)' }}>
                    {formatCurrency(inv.total_amount)}
                  </div>
                  <StatusBadge status={inv.payment_status} />
                  {inv.amount_paid > 0 && (
                    <div style={{ fontSize:'var(--text-xs)', color:'var(--color-success)', marginTop:4 }}>
                      Paid: {formatCurrency(inv.amount_paid)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewModal && (
        <Modal isOpen onClose={() => setViewModal(null)} title="Invoice Details"
          footer={<button className="btn btn-ghost" onClick={() => setViewModal(null)}>Close</button>}
        >
          <div className="grid-2" style={{ gap:'var(--space-3)' }}>
            {[
              ['Invoice #', viewModal.invoice_number],
              ['Status', <StatusBadge status={viewModal.payment_status} />],
              ['Invoice Date', formatDate(viewModal.invoice_date)],
              ['Due Date', formatDate(viewModal.due_date)],
              ['Amount', formatCurrency(viewModal.amount)],
              ['Tax', formatCurrency(viewModal.tax_amount)],
              ['Total', formatCurrency(viewModal.total_amount)],
              ['Paid So Far', formatCurrency(viewModal.amount_paid)],
              ['Balance Due', formatCurrency(viewModal.total_amount - viewModal.amount_paid)],
            ].map(([label, val]) => (
              <div key={label}>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:2 }}>{label}</div>
                <div style={{
                  fontSize:'var(--text-sm)', color:'var(--color-text-primary)',
                  fontWeight: label === 'Total' || label === 'Balance Due' ? 700 : 400,
                }}>{val}</div>
              </div>
            ))}
          </div>
          {viewModal.notes && (
            <div style={{ marginTop:'var(--space-4)' }}>
              <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Notes</div>
              <p style={{ fontSize:'var(--text-sm)' }}>{viewModal.notes}</p>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}

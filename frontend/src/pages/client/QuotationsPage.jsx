import React, { useState, useEffect } from 'react'
import { RefreshCw } from 'lucide-react'
import api from '../../services/api'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { useToast } from '../../components/common/Toast'
import { formatDate, formatCurrency } from '../../utils/formatters'

export function ClientQuotationsPage() {
  const toast = useToast()
  const [quotations, setQuotations] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [viewModal,  setViewModal]  = useState(null)

  const load = () => {
    setLoading(true)
    api.get('/quotations/my')
      .then(res => setQuotations(res.data.data ?? []))
      .catch(() => toast.error('Failed to load quotations'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  if (loading) return <div style={{ textAlign:'center', padding:'var(--space-16)' }}><div className="spinner spinner-lg" /></div>

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Quotations</h1>
          <p className="page-subtitle">View quotations sent by Connecting Aspirants</p>
        </div>
        <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
      </div>

      {quotations.length === 0 ? (
        <div className="card"><div className="empty-state">
          <p className="empty-state-title">No quotations yet</p>
          <p className="empty-state-desc">Quotations sent to you will appear here.</p>
        </div></div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-3)' }}>
          {quotations.map(q => (
            <div key={q.id} className="card" style={{ cursor:'pointer' }} onClick={() => setViewModal(q)}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div>
                  <code style={{ fontSize:'var(--text-xs)', color:'var(--color-primary-light)' }}>{q.quotation_number}</code>
                  <h3 style={{ fontSize:'var(--text-base)', fontWeight:600, color:'var(--color-text-primary)', margin:'var(--space-1) 0' }}>
                    {q.project_title}
                  </h3>
                  <div style={{ fontSize:'var(--text-sm)', color:'var(--color-text-muted)' }}>
                    Valid until: {formatDate(q.validity_date)}
                  </div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={{ fontSize:'var(--text-xl)', fontWeight:700, color:'var(--color-text-primary)' }}>
                    {formatCurrency(q.total_amount)}
                  </div>
                  <StatusBadge status={q.status} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewModal && (
        <Modal isOpen onClose={() => setViewModal(null)} title="Quotation Details"
          footer={<button className="btn btn-ghost" onClick={() => setViewModal(null)}>Close</button>}
        >
          <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-4)' }}>
            <div className="grid-2" style={{ gap:'var(--space-3)' }}>
              {[
                ['Quotation #', viewModal.quotation_number],
                ['Status', <StatusBadge status={viewModal.status} />],
                ['Date', formatDate(viewModal.quotation_date)],
                ['Valid Until', formatDate(viewModal.validity_date)],
                ['Amount', formatCurrency(viewModal.amount)],
                ['Tax', `${viewModal.tax_rate}%`],
                ['Total', formatCurrency(viewModal.total_amount)],
              ].map(([label, val]) => (
                <div key={label}>
                  <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:2 }}>{label}</div>
                  <div style={{ fontSize:'var(--text-sm)', color:'var(--color-text-primary)', fontWeight: label === 'Total' ? 700 : 400 }}>{val}</div>
                </div>
              ))}
            </div>
            {viewModal.scope_of_work && (
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Scope of Work</div>
                <p style={{ fontSize:'var(--text-sm)', lineHeight:'var(--lh-relaxed)', whiteSpace:'pre-wrap' }}>{viewModal.scope_of_work}</p>
              </div>
            )}
            {viewModal.terms_and_conditions && (
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Terms & Conditions</div>
                <p style={{ fontSize:'var(--text-sm)', lineHeight:'var(--lh-relaxed)', whiteSpace:'pre-wrap' }}>{viewModal.terms_and_conditions}</p>
              </div>
            )}
            {viewModal.payment_terms && (
              <div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:4 }}>Payment Terms</div>
                <p style={{ fontSize:'var(--text-sm)' }}>{viewModal.payment_terms}</p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}

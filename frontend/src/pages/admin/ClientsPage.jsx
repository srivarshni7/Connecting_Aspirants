import React, { useState, useEffect, useCallback } from 'react'
import { Search, Eye, RefreshCw, Users } from 'lucide-react'
import { clientService } from '../../services/clientService'
import { Modal } from '../../components/common/Modal'
import { Pagination } from '../../components/common/Pagination'
import { useToast } from '../../components/common/Toast'
import { formatDate } from '../../utils/formatters'

export function ClientsPage() {
  const toast = useToast()
  const [items,   setItems]   = useState([])
  const [total,   setTotal]   = useState(0)
  const [page,    setPage]    = useState(1)
  const [search,  setSearch]  = useState('')
  const [loading, setLoading] = useState(true)
  const [viewModal, setViewModal] = useState(null)
  const perPage = 20

  const load = useCallback(() => {
    setLoading(true)
    clientService.list({ search: search || undefined, page, per_page: perPage })
      .then(res => { setItems(res.data.data?.items ?? []); setTotal(res.data.data?.total ?? 0) })
      .catch(() => toast.error('Failed to load clients'))
      .finally(() => setLoading(false))
  }, [search, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [search])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clients</h1>
          <p className="page-subtitle">Manage registered clients and their portal access</p>
        </div>
        <button className="btn btn-ghost" onClick={load}><RefreshCw size={16} /></button>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap" style={{ flex:1 }}>
          <Search size={16} className="search-icon" />
          <input className="form-input" placeholder="Search clients…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card" style={{ padding:0 }}>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Company</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Portal Access</th>
                <th>Registered</th>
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
                    <div className="empty-state-icon"><Users size={28} /></div>
                    <p className="empty-state-title">No clients registered yet</p>
                    <p className="empty-state-desc">Clients are registered when a quotation is accepted.</p>
                  </div>
                </td></tr>
              ) : items.map(c => (
                <tr key={c.id}>
                  <td><div style={{ fontWeight:600, color:'var(--color-text-primary)' }}>{c.full_name}</div></td>
                  <td>{c.company_name || '—'}</td>
                  <td style={{ fontSize:'var(--text-sm)' }}>{c.email}</td>
                  <td>{c.phone || '—'}</td>
                  <td>
                    <span className={`badge ${c.has_portal_access ? 'badge-active' : 'badge-draft'}`}>
                      {c.has_portal_access ? 'Active' : 'No Access'}
                    </span>
                  </td>
                  <td>{formatDate(c.registration_date)}</td>
                  <td>
                    <span className={`badge ${c.is_active ? 'badge-active' : 'badge-rejected'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-ghost btn-sm" onClick={() => setViewModal(c)}>
                      <Eye size={15} />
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

      {viewModal && (
        <Modal isOpen onClose={() => setViewModal(null)} title="Client Details"
          footer={<button className="btn btn-ghost" onClick={() => setViewModal(null)}>Close</button>}
        >
          <div className="grid-2" style={{ gap:'var(--space-3)' }}>
            {[
              ['Full Name', viewModal.full_name],
              ['Company', viewModal.company_name || '—'],
              ['Email', viewModal.email],
              ['Phone', viewModal.phone || '—'],
              ['Registered', formatDate(viewModal.registration_date)],
              ['Portal Access', viewModal.has_portal_access ? '✅ Active' : '❌ Not set up'],
              ['Address', viewModal.address || '—'],
            ].map(([label, val]) => (
              <div key={label}>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--color-text-muted)', marginBottom:2 }}>{label}</div>
                <div style={{ fontSize:'var(--text-sm)', color:'var(--color-text-primary)' }}>{val}</div>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}

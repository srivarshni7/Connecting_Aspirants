import React, { useState, useEffect, useRef } from 'react'
import { Save, Plus, Edit2, Trash2, Upload, CheckCircle, AlertTriangle, Mail } from 'lucide-react'
import { settingsService } from '../../services/settingsService'
import { Modal } from '../../components/common/Modal'
import { useToast } from '../../components/common/Toast'
import api from '../../services/api'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

const SETTING_GROUPS = [
  {
    id: 'company',
    label: 'Company Information',
    keys: [
      { key: 'company_name',     label: 'Company Name' },
      { key: 'company_subtitle', label: 'Subtitle (shown on quotations)' },
      { key: 'company_email',    label: 'Company Email' },
      { key: 'company_phone',    label: 'Company Phone' },
      { key: 'company_address',  label: 'Company Address', multiline: true },
      { key: 'company_website',  label: 'Website URL' },
    ],
  },
  {
    id: 'financial',
    label: 'Financial & Currency',
    keys: [
      { key: 'currency_code',    label: 'Currency Code (e.g. INR)' },
      { key: 'currency_symbol',  label: 'Currency Symbol (e.g. ₹)' },
      { key: 'default_tax_rate', label: 'Default GST / Tax Rate (%)', type: 'number' },
      { key: 'default_tax_label',label: 'Tax Label (e.g. GST, VAT)' },
    ],
  },
  {
    id: 'bank',
    label: 'Bank Details',
    note: 'These appear on every quotation PDF. Confirm accuracy before saving.',
    keys: [
      { key: 'bank_account_name',   label: 'Account Name' },
      { key: 'bank_name',           label: 'Bank Name' },
      { key: 'bank_account_number', label: 'Account Number' },
      { key: 'bank_branch',         label: 'Branch' },
      { key: 'bank_ifsc',           label: 'IFSC Code' },
    ],
  },
  {
    id: 'quotation',
    label: 'Quotation Defaults',
    note: 'These values pre-fill the quotation creation form.',
    keys: [
      { key: 'default_package_duration',  label: 'Default Package Duration' },
      { key: 'default_prepared_by',       label: 'Default "Prepared By" Name' },
      { key: 'default_prepared_by_title', label: 'Default Job Title' },
      { key: 'default_quotation_terms',   label: 'Default Terms & Conditions', multiline: true, rows: 7 },
    ],
  },
]

export function SettingsPage() {
  const toast = useToast()
  const [tab, setTab] = useState('company')
  const [form, setForm] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [faqs, setFaqs] = useState([])
  const [faqModal, setFaqModal] = useState(null)
  const [logoUrl, setLogoUrl] = useState(`${API_BASE}/settings/logo?t=${Date.now()}`)
  const [logoFailed, setLogoFailed] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    settingsService.getAll()
      .then(res => { setForm(res.data.data ?? {}); })
      .catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (tab === 'faq') {
      settingsService.getFaqs()
        .then(res => setFaqs(res.data.data ?? []))
        .catch(() => toast.error('Failed to load FAQs'))
    }
  }, [tab])

  async function handleSave() {
    setSaving(true)
    try {
      await settingsService.update(form)
      toast.success('Settings saved successfully')
    } catch { toast.error('Failed to save settings') }
    finally { setSaving(false) }
  }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { toast.error('Logo must be under 5 MB'); return }

    const fd = new FormData()
    fd.append('logo', file)
    setUploading(true)
    try {
      await api.post('/settings/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setLogoFailed(false)
      setLogoUrl(`${API_BASE}/settings/logo?t=${Date.now()}`)
      toast.success('Logo uploaded successfully')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Logo upload failed')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleTestEmail() {
    try {
      const res = await settingsService.testEmail()
      toast.info(res.data.message || 'Test email sent')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Email test failed')
    }
  }

  async function handleDeleteFaq(id) {
    if (!window.confirm('Remove this FAQ?')) return
    try {
      await settingsService.deleteFaq(id)
      toast.success('FAQ removed')
      setFaqs(faqs.filter(f => f.id !== id))
    } catch { toast.error('Failed to remove FAQ') }
  }

  if (loading) return (
    <div style={{ textAlign: 'center', padding: 'var(--space-16)' }}>
      <div className="spinner spinner-lg" />
    </div>
  )

  const currentGroup = SETTING_GROUPS.find(g => g.id === tab)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure company information, branding and quotation defaults</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {[
          { key: 'company',   label: 'Company' },
          { key: 'financial', label: 'Financial' },
          { key: 'bank',      label: 'Bank Details' },
          { key: 'quotation', label: 'Quotation Defaults' },
          { key: 'logo',      label: 'Logo & Branding' },
          { key: 'email',     label: 'Email' },
          { key: 'faq',       label: 'FAQ Content' },
        ].map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {/* Settings form groups */}
      {currentGroup && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{currentGroup.label}</h3>
            </div>
            {currentGroup.note && (
              <div className="alert alert-warning" style={{ marginBottom: 'var(--space-4)' }}>
                <AlertTriangle size={15} /> {currentGroup.note}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {currentGroup.keys.map(({ key, label, multiline, rows, type }) => (
                <div key={key} className="form-group">
                  <label className="form-label">{label}</label>
                  {multiline ? (
                    <textarea
                      className="form-textarea"
                      rows={rows || 4}
                      value={form[key] ?? ''}
                      onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                    />
                  ) : (
                    <input
                      className="form-input"
                      type={type || 'text'}
                      value={form[key] ?? ''}
                      onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving
                ? <><div className="spinner spinner-sm" /> Saving…</>
                : <><Save size={16} /> Save Settings</>
              }
            </button>
          </div>
        </div>
      )}

      {/* Logo tab */}
      {tab === 'logo' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <div className="card">
            <div className="card-header"><h3 className="card-title">Company Logo</h3></div>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-6)' }}>
              This logo appears on the login page and all generated quotation PDFs.
              Upload a PNG, JPG, or WEBP file (max 5 MB). Recommended: transparent background PNG or WEBP.
            </p>

            {/* Current logo preview */}
            <div style={{
              background: 'var(--color-surface-raised)', borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-6)', textAlign: 'center', marginBottom: 'var(--space-6)',
              border: '1px solid var(--color-border-subtle)',
            }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-3)' }}>
                Current Logo
              </div>
              {!logoFailed ? (
                <img
                  src={logoUrl}
                  alt="Company logo"
                  style={{ maxHeight: 100, maxWidth: 300, objectFit: 'contain', margin: '0 auto' }}
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <div style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: 100, height: 60, background: 'linear-gradient(135deg, #1565C0, #FF8F00)',
                  borderRadius: 'var(--radius-md)', color: '#fff',
                  fontWeight: 700, fontSize: 'var(--text-xl)',
                }}>CA</div>
              )}
            </div>

            <input
              ref={fileRef}
              type="file"
              id="logo-upload"
              accept=".png,.jpg,.jpeg,.webp"
              style={{ display: 'none' }}
              onChange={handleLogoUpload}
            />
            <label htmlFor="logo-upload">
              <div
                className="btn btn-primary"
                style={{ display: 'inline-flex', cursor: 'pointer' }}
                onClick={() => !uploading && fileRef.current?.click()}
              >
                {uploading
                  ? <><div className="spinner spinner-sm" /> Uploading…</>
                  : <><Upload size={16} /> Upload New Logo</>
                }
              </div>
            </label>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-3)' }}>
              To use the actual Connecting Aspirants logo, upload the
              <code style={{ margin: '0 4px', background: 'var(--color-surface-high)', padding: '1px 6px', borderRadius: 4 }}>
                logo_editing-removebg-preview.webp
              </code>
              file here.
            </p>
          </div>
        </div>
      )}

      {/* Email tab */}
      {tab === 'email' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <div className="card">
            <div className="card-header"><h3 className="card-title">SMTP Email Configuration</h3></div>
            <div className="alert alert-info" style={{ marginBottom: 'var(--space-5)' }}>
              <Mail size={16} />
              <div>
                SMTP credentials are configured via environment variables in
                <code style={{ margin: '0 4px', background: 'var(--color-surface-high)', padding: '1px 6px', borderRadius: 4 }}>
                  backend/.env
                </code>.
                Set <code>DEV_EMAIL_MODE=false</code> and configure SMTP_HOST, SMTP_PORT, SMTP_USER,
                SMTP_PASS for real email delivery.
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {[
                { key: 'company_email', label: 'Sender / Company Email' },
                { key: 'company_name',  label: 'Sender Display Name' },
              ].map(({ key, label }) => (
                <div key={key} className="form-group">
                  <label className="form-label">{label}</label>
                  <input className="form-input" value={form[key] ?? ''}
                    onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                <Save size={16} /> Save
              </button>
              <button className="btn btn-outline" onClick={handleTestEmail}>
                <Mail size={16} /> Send Test Email
              </button>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><h3 className="card-title">Environment Variables Reference</h3></div>
            <table className="table" style={{ fontSize: 'var(--text-xs)' }}>
              <tbody>
                {[
                  ['DEV_EMAIL_MODE',  'true = log emails, false = send real emails'],
                  ['SMTP_HOST',       'e.g. smtp.gmail.com'],
                  ['SMTP_PORT',       'e.g. 587 (TLS) or 465 (SSL)'],
                  ['SMTP_USE_TLS',    'true or false'],
                  ['SMTP_USER',       'Your SMTP username / email'],
                  ['SMTP_PASS',       'App password (never expose in frontend)'],
                ].map(([k, v]) => (
                  <tr key={k}>
                    <td><code style={{ color: 'var(--color-primary-light)' }}>{k}</code></td>
                    <td style={{ color: 'var(--color-text-muted)' }}>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FAQ tab */}
      {tab === 'faq' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-4)' }}>
            <button className="btn btn-primary" onClick={() => setFaqModal('create')}>
              <Plus size={16} /> Add FAQ
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {faqs.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
                <p style={{ color: 'var(--color-text-muted)' }}>No FAQs yet. Add the first one.</p>
              </div>
            ) : faqs.map((faq, i) => (
              <div key={faq.id} className="card">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 'var(--space-2)' }}>
                      {i + 1}. {faq.question}
                    </div>
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>{faq.answer}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-1)', flexShrink: 0 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setFaqModal(faq)}>
                      <Edit2 size={15} />
                    </button>
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-error)' }}
                      onClick={() => handleDeleteFaq(faq.id)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {faqModal && (
        <FAQModal
          faq={faqModal === 'create' ? null : faqModal}
          onClose={() => setFaqModal(null)}
          onSaved={(updated) => {
            setFaqModal(null)
            if (faqModal === 'create') setFaqs(prev => [...prev, updated])
            else setFaqs(prev => prev.map(f => f.id === updated.id ? updated : f))
            toast.success('FAQ saved')
          }}
          toast={toast}
        />
      )}
    </div>
  )
}

function FAQModal({ faq, onClose, onSaved, toast }) {
  const [question, setQuestion] = useState(faq?.question ?? '')
  const [answer,   setAnswer]   = useState(faq?.answer   ?? '')
  const [order,    setOrder]    = useState(faq?.display_order ?? 0)
  const [loading,  setLoading]  = useState(false)

  async function handleSave() {
    if (!question.trim() || !answer.trim()) { toast.error('Question and answer are required.'); return }
    setLoading(true)
    try {
      let res
      if (faq) {
        res = await settingsService.updateFaq(faq.id, { question, answer, display_order: parseInt(order) })
      } else {
        res = await settingsService.createFaq({ question, answer, display_order: parseInt(order) })
      }
      onSaved(res.data.data)
    } catch { toast.error('Failed to save FAQ') }
    finally { setLoading(false) }
  }

  return (
    <Modal isOpen onClose={onClose} title={faq ? 'Edit FAQ' : 'New FAQ'}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? <div className="spinner spinner-sm" /> : 'Save'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="form-group">
          <label className="form-label">Question <span className="required">*</span></label>
          <input className="form-input" value={question} onChange={e => setQuestion(e.target.value)}
            placeholder="Enter the question…" />
        </div>
        <div className="form-group">
          <label className="form-label">Answer <span className="required">*</span></label>
          <textarea className="form-textarea" rows={4} value={answer}
            onChange={e => setAnswer(e.target.value)} placeholder="Enter the answer…" />
        </div>
        <div className="form-group">
          <label className="form-label">Display Order</label>
          <input className="form-input" type="number" value={order} onChange={e => setOrder(e.target.value)} />
        </div>
      </div>
    </Modal>
  )
}

import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, Send, CheckCircle, Upload, X,
} from 'lucide-react'
import api from '../../services/api'
import { SERVICE_CATEGORIES } from '../../utils/constants'
import { isRequired, isEmail, isPhone, validate } from '../../utils/validators'

const TIMELINES = [
  'Within 1 week',
  '1–2 weeks',
  '2–4 weeks',
  '1–2 months',
  '2–3 months',
  '3+ months',
  'Flexible',
]

const RULES = {
  client_name:         [{ fn: v => isRequired(v),    message: 'Your name is required.' }],
  email:               [{ fn: v => isRequired(v),    message: 'Email is required.' },
                        { fn: v => isEmail(v),        message: 'Please enter a valid email address.' }],
  phone:               [{ fn: v => !v || isPhone(v), message: 'Please enter a valid phone number.' }],
  service_category:    [{ fn: v => isRequired(v),    message: 'Please select a service category.' }],
  project_title:       [{ fn: v => isRequired(v),    message: 'Project title is required.' }],
  project_description: [{ fn: v => isRequired(v),    message: 'Project description is required.' }],
}

const INITIAL = {
  client_name: '', company_name: '', email: '', phone: '',
  service_category: '', project_title: '', project_description: '',
  requirements: '', expected_budget: '', expected_timeline: '',
  additional_notes: '',
}

export function RequestQuotePage() {
  const [values, setValues]       = useState(INITIAL)
  const [errors, setErrors]       = useState({})
  const [file, setFile]           = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted]   = useState(null) // { request_code }
  const [apiError, setApiError]     = useState('')

  function handleChange(e) {
    const { name, value } = e.target
    setValues(v => ({ ...v, [name]: value }))
    if (errors[name]) setErrors(e => ({ ...e, [name]: '' }))
  }

  function handleFile(e) {
    const f = e.target.files[0]
    if (f && f.size > 10 * 1024 * 1024) {
      setErrors(er => ({ ...er, file: 'File must be smaller than 10 MB.' }))
      return
    }
    setFile(f)
    setErrors(er => ({ ...er, file: '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const { isValid, errors: vErr } = validate(values, RULES)
    if (!isValid) { setErrors(vErr); return }

    setSubmitting(true)
    setApiError('')
    try {
      const form = new FormData()
      Object.entries(values).forEach(([k, v]) => { if (v) form.append(k, v) })
      if (file) form.append('attachment', file)

      const res = await api.post('/requests', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setSubmitted({ request_code: res.data.data.request_code })
    } catch (err) {
      setApiError(err.displayMessage || 'Failed to submit request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center',
        justifyContent: 'center', padding: 'var(--space-8)',
        paddingTop: '100px',
      }}>
        <div className="card" style={{ maxWidth: 520, width: '100%', textAlign: 'center', padding: 'var(--space-12)' }}>
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: 'var(--color-success-bg)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto var(--space-6)',
          }}>
            <CheckCircle size={36} color="var(--color-success)" />
          </div>
          <h2 style={{ marginBottom: 'var(--space-3)' }}>Request Submitted!</h2>
          <p style={{ marginBottom: 'var(--space-6)' }}>
            Thank you. Your project request has been received.
          </p>
          <div style={{
            background: 'var(--color-surface-raised)', borderRadius: 'var(--radius-md)',
            padding: 'var(--space-4)', marginBottom: 'var(--space-8)',
          }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 4 }}>
              Your Request ID
            </div>
            <div style={{
              fontSize: 'var(--text-xl)', fontWeight: 700,
              color: 'var(--color-primary-light)', fontFamily: 'var(--font-mono)',
            }}>
              {submitted.request_code}
            </div>
          </div>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-8)' }}>
            Our team will review your requirements and reach out with a detailed quotation.
            Please save your Request ID for reference.
          </p>
          <Link to="/" className="btn btn-primary">
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{ paddingTop: '90px', paddingBottom: 'var(--space-16)', minHeight: '100vh' }}>
      <div className="container" style={{ maxWidth: 760 }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)',
            color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-8)',
            textDecoration: 'none', transition: 'color var(--transition-fast)',
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--color-primary-light)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--color-text-muted)'}
        >
          <ArrowLeft size={16} /> Back to Home
        </Link>

        <div className="page-header">
          <div>
            <h1 className="page-title" style={{ fontSize: 'var(--text-3xl)' }}>Request a Quote</h1>
            <p className="page-subtitle">
              Tell us about your project and we will prepare a detailed quotation.
            </p>
          </div>
        </div>

        {apiError && (
          <div className="alert alert-error" style={{ marginBottom: 'var(--space-6)' }}>
            {apiError}
          </div>
        )}

        <div className="card">
          <form onSubmit={handleSubmit} noValidate>
            <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-6)' }}>Contact Information</h3>
            <div className="grid-2" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="form-group">
                <label className="form-label">Full Name <span className="required">*</span></label>
                <input name="client_name" value={values.client_name} onChange={handleChange}
                  className={`form-input ${errors.client_name ? 'error' : ''}`}
                  placeholder="Your full name" />
                {errors.client_name && <span className="form-error">{errors.client_name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input name="company_name" value={values.company_name} onChange={handleChange}
                  className="form-input" placeholder="Your company (optional)" />
              </div>
            </div>

            <div className="grid-2" style={{ marginBottom: 'var(--space-8)' }}>
              <div className="form-group">
                <label className="form-label">Email Address <span className="required">*</span></label>
                <input name="email" type="email" value={values.email} onChange={handleChange}
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="you@example.com" />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input name="phone" type="tel" value={values.phone} onChange={handleChange}
                  className={`form-input ${errors.phone ? 'error' : ''}`}
                  placeholder="+91 XXXXX XXXXX" />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
            </div>

            <div className="divider" />
            <h3 style={{ fontSize: 'var(--text-lg)', margin: 'var(--space-6) 0' }}>Project Details</h3>

            <div className="grid-2" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="form-group">
                <label className="form-label">Service Category <span className="required">*</span></label>
                <select name="service_category" value={values.service_category} onChange={handleChange}
                  className={`form-select ${errors.service_category ? 'error' : ''}`}>
                  <option value="">Select a service…</option>
                  {SERVICE_CATEGORIES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {errors.service_category && <span className="form-error">{errors.service_category}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Expected Timeline</label>
                <select name="expected_timeline" value={values.expected_timeline} onChange={handleChange}
                  className="form-select">
                  <option value="">Select timeline…</option>
                  {TIMELINES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 'var(--space-5)' }}>
              <label className="form-label">Project Title <span className="required">*</span></label>
              <input name="project_title" value={values.project_title} onChange={handleChange}
                className={`form-input ${errors.project_title ? 'error' : ''}`}
                placeholder="e.g. Company Website Redesign" />
              {errors.project_title && <span className="form-error">{errors.project_title}</span>}
            </div>

            <div className="form-group" style={{ marginBottom: 'var(--space-5)' }}>
              <label className="form-label">Project Description <span className="required">*</span></label>
              <textarea name="project_description" value={values.project_description}
                onChange={handleChange} rows={4}
                className={`form-textarea ${errors.project_description ? 'error' : ''}`}
                placeholder="Describe what you want to achieve with this project…" />
              {errors.project_description && <span className="form-error">{errors.project_description}</span>}
            </div>

            <div className="form-group" style={{ marginBottom: 'var(--space-5)' }}>
              <label className="form-label">Specific Requirements</label>
              <textarea name="requirements" value={values.requirements} onChange={handleChange}
                rows={3} className="form-textarea"
                placeholder="Any specific features, integrations or technical requirements…" />
            </div>

            <div className="grid-2" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="form-group">
                <label className="form-label">Expected Budget (optional)</label>
                <input name="expected_budget" type="number" min="0" value={values.expected_budget}
                  onChange={handleChange} className="form-input" placeholder="Amount in INR" />
              </div>
              <div className="form-group">
                <label className="form-label">Attachment</label>
                <div style={{ position: 'relative' }}>
                  <input type="file" id="attachment" onChange={handleFile} style={{ display: 'none' }}
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip" />
                  <label htmlFor="attachment" className="form-input" style={{
                    display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
                    cursor: 'pointer', color: file ? 'var(--color-text-primary)' : 'var(--color-text-disabled)',
                  }}>
                    <Upload size={16} />
                    {file ? file.name : 'Choose file (max 10 MB)'}
                  </label>
                  {file && (
                    <button type="button" onClick={() => setFile(null)} style={{
                      position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: 'var(--color-text-muted)',
                    }}>
                      <X size={16} />
                    </button>
                  )}
                </div>
                {errors.file && <span className="form-error">{errors.file}</span>}
                <span className="form-hint">PDF, Word, images or ZIP files accepted</span>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 'var(--space-8)' }}>
              <label className="form-label">Additional Notes</label>
              <textarea name="additional_notes" value={values.additional_notes}
                onChange={handleChange} rows={3} className="form-textarea"
                placeholder="Anything else we should know…" />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
              <Link to="/" className="btn btn-ghost">Cancel</Link>
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                {submitting ? (
                  <><div className="spinner spinner-sm" /> Submitting…</>
                ) : (
                  <><Send size={18} /> Submit Request</>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

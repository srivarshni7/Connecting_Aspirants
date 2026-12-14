import React, { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/common/Toast'
import { authService } from '../services/authService'
import { User, Lock, Shield, Briefcase } from 'lucide-react'
import { formatDate } from '../utils/formatters'

export function ProfilePage() {
  const { user }  = useAuth()
  const toast     = useToast()
  const [currentPw,  setCurrentPw]  = useState('')
  const [newPw,      setNewPw]      = useState('')
  const [confirmPw,  setConfirmPw]  = useState('')
  const [saving,     setSaving]     = useState(false)
  const [pwError,    setPwError]    = useState('')

  const RoleIcon = user?.role === 'admin' ? Shield : user?.role === 'employee' ? Briefcase : User

  async function handleChangePassword(e) {
    e.preventDefault()
    setPwError('')
    if (newPw !== confirmPw) { setPwError('New passwords do not match.'); return }
    if (newPw.length < 8)    { setPwError('Password must be at least 8 characters.'); return }
    setSaving(true)
    try {
      await authService.changePassword(currentPw, newPw)
      toast.success('Password changed successfully')
      setCurrentPw(''); setNewPw(''); setConfirmPw('')
    } catch (err) {
      setPwError(err.response?.data?.message || err.displayMessage || 'Failed to change password')
    } finally { setSaving(false) }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Account information and security settings</p>
        </div>
      </div>

      <div className="grid-2">
        {/* Profile card */}
        <div className="card">
          <div className="card-header"><h3 className="card-title">Account Details</h3></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)', marginBottom: 'var(--space-6)' }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 'var(--text-2xl)', fontWeight: 700, color: '#fff',
              flexShrink: 0,
            }}>
              {(user?.name || user?.email || '?')[0].toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 'var(--text-xl)', color: 'var(--color-text-primary)' }}>
                {user?.name || 'User'}
              </div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)', marginTop: 2 }}>
                {user?.email}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                <RoleIcon size={14} />
                <span className={`badge badge-${user?.role === 'admin' ? 'approved' : user?.role === 'employee' ? 'in-progress' : 'sent'}`} style={{ textTransform: 'capitalize' }}>
                  {user?.role}
                </span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {user?.employee_id && (
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>Employee ID</div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>CA-EMP-{String(user.employee_id).padStart(4, '0')}</div>
              </div>
            )}
            {user?.client_id && (
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>Client ID</div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>CA-CLI-{String(user.client_id).padStart(4, '0')}</div>
              </div>
            )}
          </div>
        </div>

        {/* Change password */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Lock size={16} style={{ marginRight: 6 }} />Change Password</h3>
          </div>
          {pwError && <div className="alert alert-error" style={{ marginBottom: 'var(--space-4)' }}>{pwError}</div>}
          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className="form-group">
              <label className="form-label">Current Password <span className="required">*</span></label>
              <input type="password" className="form-input" value={currentPw}
                onChange={e => setCurrentPw(e.target.value)} placeholder="••••••••" required />
            </div>
            <div className="form-group">
              <label className="form-label">New Password <span className="required">*</span></label>
              <input type="password" className="form-input" value={newPw}
                onChange={e => setNewPw(e.target.value)} placeholder="Min 8 characters" required />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password <span className="required">*</span></label>
              <input type="password" className="form-input" value={confirmPw}
                onChange={e => setConfirmPw(e.target.value)} placeholder="Repeat new password" required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><div className="spinner spinner-sm" /> Saving…</> : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

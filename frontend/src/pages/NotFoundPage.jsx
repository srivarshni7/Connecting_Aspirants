import React from 'react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div style={{
      minHeight: '60vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', textAlign: 'center',
      gap: '1.5rem', padding: '2rem',
    }}>
      <div style={{ fontSize: '5rem', fontWeight: 800, color: 'var(--color-primary)', opacity: 0.3 }}>404</div>
      <h2 style={{ fontSize: 'var(--text-2xl)', color: 'var(--color-text-primary)' }}>Page Not Found</h2>
      <p style={{ color: 'var(--color-text-muted)' }}>The page you are looking for does not exist.</p>
      <Link to="/" className="btn btn-primary">Back to Home</Link>
    </div>
  )
}

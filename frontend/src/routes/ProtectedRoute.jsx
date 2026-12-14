import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

/**
 * ProtectedRoute — guards a route by role.
 * This is a UX convenience layer only.
 * All actual authorization is enforced by the backend.
 */
export function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--color-bg)',
      }}>
        <div className="spinner spinner-lg" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to the appropriate dashboard for the user's actual role
    const roleHome = {
      admin:    '/admin/dashboard',
      employee: '/employee/dashboard',
      client:   '/client/dashboard',
    }
    return <Navigate to={roleHome[user.role] ?? '/'} replace />
  }

  return children
}

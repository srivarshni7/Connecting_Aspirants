import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { ClientLayout }   from '../layouts/ClientLayout'
import { ClientDashboard }     from '../pages/client/DashboardPage'
import { ClientProjectsPage }  from '../pages/client/ProjectsPage'
import { ClientQuotationsPage } from '../pages/client/QuotationsPage'
import { ClientInvoicesPage }  from '../pages/client/InvoicesPage'
import { ProfilePage }         from '../pages/ProfilePage'

export function ClientRoutes() {
  return (
    <ProtectedRoute allowedRoles={['client']}>
      <Routes>
        <Route element={<ClientLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard"   element={<ClientDashboard />} />
          <Route path="projects/*"  element={<ClientProjectsPage />} />
          <Route path="quotations/*" element={<ClientQuotationsPage />} />
          <Route path="invoices/*"  element={<ClientInvoicesPage />} />
          <Route path="profile"     element={<ProfilePage />} />
        </Route>
      </Routes>
    </ProtectedRoute>
  )
}

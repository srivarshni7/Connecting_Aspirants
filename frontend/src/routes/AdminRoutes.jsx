import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { AdminLayout } from '../layouts/AdminLayout'
import { AdminDashboard }   from '../pages/admin/DashboardPage'
import { RequestsPage }     from '../pages/admin/RequestsPage'
import { QuotationsPage }   from '../pages/admin/QuotationsPage'
import { ProjectsPage }     from '../pages/admin/ProjectsPage'
import { InvoicesPage }     from '../pages/admin/InvoicesPage'
import { ClientsPage }      from '../pages/admin/ClientsPage'
import { EmployeesPage }    from '../pages/admin/EmployeesPage'
import { AttendancePage }   from '../pages/admin/AttendancePage'
import { ProductionPage }   from '../pages/admin/ProductionPage'
import { SettingsPage }     from '../pages/admin/SettingsPage'
import { ProfilePage }      from '../pages/ProfilePage'

export function AdminRoutes() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard"  element={<AdminDashboard />} />
          <Route path="requests/*" element={<RequestsPage />} />
          <Route path="quotations/*" element={<QuotationsPage />} />
          <Route path="projects/*" element={<ProjectsPage />} />
          <Route path="invoices/*" element={<InvoicesPage />} />
          <Route path="clients/*" element={<ClientsPage />} />
          <Route path="employees/*" element={<EmployeesPage />} />
          <Route path="attendance/*" element={<AttendancePage />} />
          <Route path="production/*" element={<ProductionPage />} />
          <Route path="settings/*" element={<SettingsPage />} />
          <Route path="profile"    element={<ProfilePage />} />
        </Route>
      </Routes>
    </ProtectedRoute>
  )
}

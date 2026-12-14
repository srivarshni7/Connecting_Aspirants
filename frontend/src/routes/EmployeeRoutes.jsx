import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { EmployeeLayout }  from '../layouts/EmployeeLayout'
import { EmployeeDashboard } from '../pages/employee/DashboardPage'
import { EmployeeTasksPage }   from '../pages/employee/TasksPage'
import { EmployeeProjectsPage } from '../pages/employee/ProjectsPage'
import { ProfilePage } from '../pages/ProfilePage'

export function EmployeeRoutes() {
  return (
    <ProtectedRoute allowedRoles={['employee']}>
      <Routes>
        <Route element={<EmployeeLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard"  element={<EmployeeDashboard />} />
          <Route path="tasks/*"    element={<EmployeeTasksPage />} />
          <Route path="projects/*" element={<EmployeeProjectsPage />} />
          <Route path="profile"    element={<ProfilePage />} />
        </Route>
      </Routes>
    </ProtectedRoute>
  )
}

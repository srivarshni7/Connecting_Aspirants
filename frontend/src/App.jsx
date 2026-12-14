import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider }   from './context/AuthContext'
import { ToastProvider }  from './components/common/Toast'
import { PublicRoutes }   from './routes/PublicRoutes'
import { AdminRoutes }    from './routes/AdminRoutes'
import { EmployeeRoutes } from './routes/EmployeeRoutes'
import { ClientRoutes }   from './routes/ClientRoutes'
import { LoginPage }      from './pages/auth/LoginPage'

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          {/* Public website */}
          <Route path="/*" element={<PublicRoutes />} />

          {/* Authentication */}
          <Route path="/login" element={<LoginPage />} />

          {/* Role dashboards */}
          <Route path="/admin/*"    element={<AdminRoutes />} />
          <Route path="/employee/*" element={<EmployeeRoutes />} />
          <Route path="/client/*"   element={<ClientRoutes />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App

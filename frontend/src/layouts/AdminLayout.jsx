import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AdminSidebar } from '../components/layout/AdminSidebar'
import { DashboardHeader } from '../components/layout/DashboardHeader'

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="dashboard-layout">
      {/* Mobile overlay */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'active' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="dashboard-main">
        <DashboardHeader
          onMenuClick={() => setSidebarOpen(true)}
          role="admin"
        />
        <div className="dashboard-content page-enter">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

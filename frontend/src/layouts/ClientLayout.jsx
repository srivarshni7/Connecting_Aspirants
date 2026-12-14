import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { ClientSidebar }   from '../components/layout/ClientSidebar'
import { DashboardHeader } from '../components/layout/DashboardHeader'

export function ClientLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="dashboard-layout">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'active' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />
      <ClientSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardHeader
          onMenuClick={() => setSidebarOpen(true)}
          role="client"
        />
        <div className="dashboard-content page-enter">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

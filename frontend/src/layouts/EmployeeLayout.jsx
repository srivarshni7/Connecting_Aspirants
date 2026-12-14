import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { EmployeeSidebar } from '../components/layout/EmployeeSidebar'
import { DashboardHeader }  from '../components/layout/DashboardHeader'

export function EmployeeLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="dashboard-layout">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'active' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />
      <EmployeeSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardHeader
          onMenuClick={() => setSidebarOpen(true)}
          role="employee"
        />
        <div className="dashboard-content page-enter">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

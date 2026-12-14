import React from 'react'
import { Routes, Route } from 'react-router-dom'
import { PublicLayout } from '../layouts/PublicLayout'
import { HomePage } from '../pages/website/HomePage'
import { RequestQuotePage } from '../pages/website/RequestQuotePage'
import { NotFoundPage } from '../pages/NotFoundPage'

export function PublicRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="request-quote" element={<RequestQuotePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

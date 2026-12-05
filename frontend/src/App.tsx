import { BrowserRouter, Outlet, Route, Routes } from 'react-router'
import { ErrorBoundary } from './components/ErrorBoundary'
import { IconRail } from './components/layout/IconRail'
import { PageHeader } from './components/layout/PageHeader'
import { Providers } from './Providers'
import { ContactPage } from './features/contacts/ContactPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { ContactsPage } from './features/contacts/ContactsPage'
import { DealPage } from './features/deals/DealPage'
import { DealsPage } from './features/deals/DealsPage'
import { OrganizationPage } from './features/organizations/OrganizationPage'
import { OrganizationsPage } from './features/organizations/OrganizationsPage'
import { PipelinePage } from './features/pipeline/PipelinePage'

function Layout() {
  return (
    <div className="app">
      <IconRail />
      <main className="app-main">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  )
}

function Placeholder({ title }: { title: string }) {
  return <PageHeader title={title} />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="organizations" element={<OrganizationsPage />} />
        <Route path="organizations/:id" element={<OrganizationPage />} />
        <Route path="contacts" element={<ContactsPage />} />
        <Route path="contacts/:id" element={<ContactPage />} />
        <Route path="deals" element={<DealsPage />} />
        <Route path="deals/:id" element={<DealPage />} />
        <Route path="pipeline" element={<PipelinePage />} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <Providers>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </Providers>
    </ErrorBoundary>
  )
}

import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/auth-store'
import AppShell from '@/components/layout/AppShell'
import Login from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import LeadPool from '@/pages/leads/LeadPool'
import LeadPipeline from '@/pages/leads/LeadPipeline'
import LeadDetail from '@/pages/leads/LeadDetail'
import HunterList from '@/pages/hunters/HunterList'
import HunterDetail from '@/pages/hunters/HunterDetail'
import ApprovalQueue from '@/pages/orders/ApprovalQueue'
import OrderDetail from '@/pages/orders/OrderDetail'
import TerritoryAssignment from '@/pages/territories/TerritoryAssignment'
import ProductCatalog from '@/pages/catalog/ProductCatalog'
import ProductDetail from '@/pages/catalog/ProductDetail'
import PricingRules from '@/pages/pricing/PricingRules'
import DiscountRules from '@/pages/pricing/DiscountRules'
import ProductAnalytics from '@/pages/analytics/ProductAnalytics'
import TerritoryAnalytics from '@/pages/analytics/TerritoryAnalytics'
import HunterAnalytics from '@/pages/analytics/HunterAnalytics'
import AlertCenter from '@/pages/alerts/AlertCenter'
import AuditLogs from '@/pages/audit/AuditLogs'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="leads/pool" element={<LeadPool />} />
        <Route path="leads/pipeline" element={<LeadPipeline />} />
        <Route path="leads/:id" element={<LeadDetail />} />
        <Route path="hunters" element={<HunterList />} />
        <Route path="hunters/:id" element={<HunterDetail />} />
        <Route path="approvals" element={<ApprovalQueue />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="territories" element={<TerritoryAssignment />} />
        <Route path="catalog" element={<ProductCatalog />} />
        <Route path="catalog/:id" element={<ProductDetail />} />
        <Route path="pricing" element={<PricingRules />} />
        <Route path="pricing/discounts" element={<DiscountRules />} />
        <Route path="analytics/products" element={<ProductAnalytics />} />
        <Route path="analytics/territories" element={<TerritoryAnalytics />} />
        <Route path="analytics/hunters" element={<HunterAnalytics />} />
        <Route path="alerts" element={<AlertCenter />} />
        <Route path="audit-logs" element={<AuditLogs />} />
      </Route>
    </Routes>
  )
}

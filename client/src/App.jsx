import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from '@/layouts/AppLayout';
import { LoadingSkeleton, SplashScreen } from '@/components/common';
import { useAuth } from '@/features/auth/AuthContext';
import { useSettingsQuery } from '@/features/settings/useSettings';

const LoginPage = lazy(() => import('@/pages/LoginPage'));
const HomePage = lazy(() => import('@/pages/HomePage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const PurchasesPage = lazy(() => import('@/pages/PurchasesPage'));
const ExpensesPage = lazy(() => import('@/pages/ExpensesPage'));
const KarigarPage = lazy(() => import('@/pages/KarigarPage'));
const SalesPage = lazy(() => import('@/pages/SalesPage'));
const GstBillPage = lazy(() => import('@/pages/GstBillPage'));
const PartyPage = lazy(() => import('@/pages/PartyPage'));
const PartyDetailPage = lazy(() => import('@/pages/PartyDetailPage'));
const ReportsPage = lazy(() => import('@/pages/ReportsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));

function PageFallback() {
  return (
    <div className="p-4 sm:p-6">
      <LoadingSkeleton variant="cards" rows={4} />
    </div>
  );
}

export default function App() {
  const { isAuthenticated, isChecking } = useAuth();
  const settingsQuery = useSettingsQuery(isAuthenticated);
  const businessName =
    settingsQuery.data?.data?.preferences?.businessName || 'Prime Rope';

  return (
    <>
      <SplashScreen businessName={businessName} durationMs={2500} />

      <Suspense fallback={<PageFallback />}>
        {isChecking ? (
          <PageFallback />
        ) : !isAuthenticated ? (
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/purchases" element={<PurchasesPage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/labour" element={<KarigarPage />} />
              <Route path="/karigar" element={<Navigate to="/labour" replace />} />
              <Route path="/sales" element={<SalesPage />} />
              <Route path="/gst-bill" element={<GstBillPage />} />
              <Route path="/party" element={<PartyPage />} />
              <Route path="/party/:id" element={<PartyDetailPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        )}
      </Suspense>
    </>
  );
}

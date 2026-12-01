import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AdminLayout } from './components/layout/AdminLayout';
import { StorefrontLayout } from './components/layout/StorefrontLayout';
import { AdminAuthGate } from './features/auth/AdminAuthGate';
import { AdminCateringPage } from './pages/admin/AdminCateringPage';
import { AdminMenuPage } from './pages/admin/AdminMenuPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { CartPage } from './pages/customer/CartPage';
import { CheckoutPage } from './pages/customer/CheckoutPage';
import { OrderStatusPage } from './pages/customer/OrderStatusPage';
import { AboutPage } from './pages/public/AboutPage';
import { CateringEnquiryPage } from './pages/public/CateringEnquiryPage';
import { CateringPage } from './pages/public/CateringPage';
import { ContactPage } from './pages/public/ContactPage';
import { FoodDetailPage } from './pages/public/FoodDetailPage';
import { HomePage } from './pages/public/HomePage';
import { MenuPage } from './pages/public/MenuPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center flex flex-col items-center gap-4">
      <span className="font-mono text-sm text-secondary">404</span>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
        Page Not Found
      </h1>
      <p className="font-body text-sm text-on-surface-variant">
        The KORA table you are looking for could not be found.
      </p>
      <div className="flex gap-3 mt-2">
        <Link
          to="/"
          className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center"
        >
          Return Home
        </Link>
        <Link
          to="/menu"
          className="min-h-[44px] px-5 py-2.5 border border-outline-variant bg-surface-container-lowest rounded-lg font-label text-sm font-medium inline-flex items-center"
        >
          Browse Menu
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
          {/* Customer Storefront Routes */}
          <Route
            path="/"
            element={
              <StorefrontLayout>
                <HomePage />
              </StorefrontLayout>
            }
          />
          <Route
            path="/menu"
            element={
              <StorefrontLayout>
                <MenuPage />
              </StorefrontLayout>
            }
          />
          <Route
            path="/menu/:slug"
            element={
              <StorefrontLayout>
                <FoodDetailPage />
              </StorefrontLayout>
            }
          />
          <Route
            path="/cart"
            element={
              <StorefrontLayout>
                <CartPage />
              </StorefrontLayout>
            }
          />
          <Route
            path="/checkout"
            element={
              <StorefrontLayout>
                <CheckoutPage />
              </StorefrontLayout>
            }
          />
          <Route
            path="/track-order"
            element={
              <StorefrontLayout>
                <OrderStatusPage />
              </StorefrontLayout>
            }
          />
          <Route
            path="/catering"
            element={
              <StorefrontLayout>
                <CateringPage />
              </StorefrontLayout>
            }
          />
          <Route
            path="/catering/enquiry"
            element={
              <StorefrontLayout>
                <CateringEnquiryPage />
              </StorefrontLayout>
            }
          />
          <Route
            path="/about"
            element={
              <StorefrontLayout>
                <AboutPage />
              </StorefrontLayout>
            }
          />
          <Route
            path="/contact"
            element={
              <StorefrontLayout>
                <ContactPage />
              </StorefrontLayout>
            }
          />

          {/* Protected Admin Routes */}
          <Route
            path="/admin"
            element={
              <AdminAuthGate>
                <AdminLayout>
                  <AdminOverviewPage />
                </AdminLayout>
              </AdminAuthGate>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <AdminAuthGate>
                <AdminLayout>
                  <AdminOrdersPage />
                </AdminLayout>
              </AdminAuthGate>
            }
          />
          <Route
            path="/admin/menu"
            element={
              <AdminAuthGate>
                <AdminLayout>
                  <AdminMenuPage />
                </AdminLayout>
              </AdminAuthGate>
            }
          />
          <Route
            path="/admin/catering"
            element={
              <AdminAuthGate>
                <AdminLayout>
                  <AdminCateringPage />
                </AdminLayout>
              </AdminAuthGate>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <AdminAuthGate>
                <AdminLayout>
                  <AdminSettingsPage />
                </AdminLayout>
              </AdminAuthGate>
            }
          />

          {/* Convenient Dashboard Alias Redirects */}
          <Route path="/dashboard" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/login" element={<Navigate to="/admin" replace />} />

          {/* 404 */}
          <Route
            path="*"
            element={
              <StorefrontLayout>
                <NotFoundPage />
              </StorefrontLayout>
            }
          />
        </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </MotionConfig>
  );
}

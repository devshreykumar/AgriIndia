import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { StoreProvider } from '@/contexts/CartContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Skeleton } from '@/components/ui/skeleton';

const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })));
const MarketplacePage = lazy(() =>
  import('@/pages/MarketplacePage').then((m) => ({ default: m.MarketplacePage })),
);
const MachineryRentalPage = lazy(() =>
  import('@/pages/MachineryRentalPage').then((m) => ({ default: m.MachineryRentalPage })),
);
const ProductDetailPage = lazy(() =>
  import('@/pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })),
);
const CartCheckoutPage = lazy(() =>
  import('@/pages/CartCheckoutPage').then((m) => ({ default: m.CartCheckoutPage })),
);
const AuthPage = lazy(() => import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const MarketPricesPage = lazy(() =>
  import('@/pages/MarketPricesPage').then((m) => ({ default: m.MarketPricesPage })),
);
const GovernmentSchemesPage = lazy(() =>
  import('@/pages/GovernmentSchemesPage').then((m) => ({ default: m.GovernmentSchemesPage })),
);
const SupportPage = lazy(() =>
  import('@/pages/LegalAndSupportPages').then((m) => ({ default: m.SupportPage })),
);
const AboutPage = lazy(() =>
  import('@/pages/LegalAndSupportPages').then((m) => ({ default: m.AboutPage })),
);
const LegalDraftPage = lazy(() =>
  import('@/pages/LegalAndSupportPages').then((m) => ({ default: m.LegalDraftPage })),
);
const FarmerDashboard = lazy(() =>
  import('@/pages/dashboards/FarmerDashboard').then((m) => ({ default: m.FarmerDashboard })),
);
const ConsumerDashboard = lazy(() =>
  import('@/pages/dashboards/ConsumerDashboard').then((m) => ({ default: m.ConsumerDashboard })),
);
const SupplierDashboard = lazy(() =>
  import('@/pages/dashboards/SupplierDashboard').then((m) => ({ default: m.SupplierDashboard })),
);
const AdminDashboard = lazy(() =>
  import('@/pages/dashboards/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);

function PageLoader() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 p-8">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <StoreProvider>
              <BrowserRouter>
                <div className="flex min-h-screen flex-col bg-[#F7F8F0] text-[#1F2937] dark:bg-[#0B120E] dark:text-slate-100">
                  <Navbar />
                  <div className="flex-1">
                    <Suspense fallback={<PageLoader />}>
                      <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/marketplace" element={<MarketplacePage vertical="produce" />} />
                        <Route
                          path="/farm-essentials"
                          element={<MarketplacePage vertical="essentials" />}
                        />
                        <Route path="/machinery" element={<MachineryRentalPage />} />
                        <Route path="/product/:slug" element={<ProductDetailPage />} />
                        <Route path="/checkout" element={<CartCheckoutPage />} />
                        <Route path="/auth" element={<AuthPage />} />
                        <Route path="/market-prices" element={<MarketPricesPage />} />
                        <Route path="/government-schemes" element={<GovernmentSchemesPage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/support" element={<SupportPage />} />
                        <Route path="/legal/terms" element={<LegalDraftPage docKey="terms" />} />
                        <Route path="/legal/privacy" element={<LegalDraftPage docKey="privacy" />} />
                        <Route path="/legal/shipping" element={<LegalDraftPage docKey="shipping" />} />
                        <Route
                          path="/legal/seller-agreement"
                          element={<LegalDraftPage docKey="seller-agreement" />}
                        />

                        <Route
                          path="/dashboard/farmer"
                          element={
                            <ProtectedRoute allowedRoles={['farmer', 'admin']}>
                              <FarmerDashboard />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/dashboard/consumer"
                          element={
                            <ProtectedRoute
                              allowedRoles={['consumer', 'business_buyer', 'farmer', 'supplier', 'admin']}
                            >
                              <ConsumerDashboard />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/dashboard/supplier"
                          element={
                            <ProtectedRoute allowedRoles={['supplier', 'admin']}>
                              <SupplierDashboard />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/dashboard/admin"
                          element={
                            <ProtectedRoute allowedRoles={['admin']}>
                              <AdminDashboard />
                            </ProtectedRoute>
                          }
                        />
                      </Routes>
                    </Suspense>
                  </div>
                  <Footer />
                </div>
              </BrowserRouter>
            </StoreProvider>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

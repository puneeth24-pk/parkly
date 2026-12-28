/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { X } from 'lucide-react';
import { Footer } from './components/Footer/Footer';
import { Navbar } from './components/Navbar/Navbar';
import { NotificationDrawer } from './components/Notifications/NotificationDrawer';
import { ParklyProvider, useParkly } from './context/ParklyContext';
import { AdminDashboardPage } from './pages/AdminDashboard/AdminDashboardPage';
import { AuthPage } from './pages/Auth/AuthPage';
import { BookingPage } from './pages/Booking/BookingPage';
import { CustomerDashboardPage } from './pages/CustomerDashboard/CustomerDashboardPage';
import { ExplorePage } from './pages/Explore/ExplorePage';
import { FleetDashboardPage } from './pages/FleetDashboard/FleetDashboardPage';
import { HighwayServicesPage } from './pages/HighwayServices/HighwayServicesPage';
import { HomePage } from './pages/Home/HomePage';
import { ListYourSpacePage } from './pages/ListYourSpace/ListYourSpacePage';
import { MobilityHubPage } from './pages/MobilityHub/MobilityHubPage';
import { OwnerDashboardPage } from './pages/OwnerDashboard/OwnerDashboardPage';
import { ParkingDetailsPage } from './pages/ParkingDetails/ParkingDetailsPage';
import { ProfilePage } from './pages/Profile/ProfilePage';

function ParklyShell() {
  const { activePage, mapsQuotaExceeded, dismissMapsQuotaBanner, toasts, dismissToast } =
    useParkly();

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <HomePage />;
      case 'explore':
        return <ExplorePage />;
      case 'parking-details':
        return <ParkingDetailsPage />;
      case 'list-space':
        return <ListYourSpacePage />;
      case 'booking':
        return <BookingPage />;
      case 'mobility-hub':
        return <MobilityHubPage />;
      case 'highway-services':
        return <HighwayServicesPage />;
      case 'owner-dashboard':
        return <OwnerDashboardPage />;
      case 'customer-dashboard':
        return <CustomerDashboardPage />;
      case 'fleet-dashboard':
        return <FleetDashboardPage />;
      case 'admin-dashboard':
        return <AdminDashboardPage />;
      case 'auth':
        return <AuthPage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070B14] text-slate-100">
      {/* Demo Key Quota Banner per Google Maps Platform Case A */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm flex items-center justify-center gap-3">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
          <button
            type="button"
            onClick={dismissMapsQuotaBanner}
            aria-label="Dismiss notice"
            className="text-amber-900 hover:text-amber-950 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Navbar />

      <main className="flex-1">{renderPage()}</main>

      <Footer />

      <NotificationDrawer />

      {/* Toast stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl px-4 py-3 text-xs font-medium shadow-2xl border flex items-center justify-between gap-3 ${
                t.variant === 'error'
                  ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
                  : t.variant === 'info'
                  ? 'bg-[#0F172A]/95 border-white/15 text-slate-100'
                  : 'bg-[#092419]/95 border-[#22E58B]/40 text-[#9CF7CC]'
              }`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ParklyProvider>
      <ParklyShell />
    </ParklyProvider>
  );
}

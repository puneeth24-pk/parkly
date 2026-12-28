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
import { CitiesPage } from './pages/Cities/CitiesPage';
import { CustomerDashboardPage } from './pages/CustomerDashboard/CustomerDashboardPage';
import { ExplorePage } from './pages/Explore/ExplorePage';
import { FleetDashboardPage } from './pages/FleetDashboard/FleetDashboardPage';
import { HighwaysPage } from './pages/Highways/HighwaysPage';
import { HighwayServicesPage } from './pages/HighwayServices/HighwayServicesPage';
import { HomePage } from './pages/Home/HomePage';
import { ListYourSpacePage } from './pages/ListYourSpace/ListYourSpacePage';
import { MobilityHubPage } from './pages/MobilityHub/MobilityHubPage';
import { OwnerDashboardPage } from './pages/OwnerDashboard/OwnerDashboardPage';
import { ParkingDetailsPage } from './pages/ParkingDetails/ParkingDetailsPage';
import { ProfilePage } from './pages/Profile/ProfilePage';

function ParklyShell() {
  const { activePage, toasts, dismissToast } = useParkly();

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <HomePage />;
      case 'cities':
        return <CitiesPage />;
      case 'highways':
        return <HighwaysPage />;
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
    <div className="min-h-screen flex flex-col bg-[#F8F9FE] text-slate-900">
      <Navbar />

      <main className="flex-1">{renderPage()}</main>

      <Footer />

      <NotificationDrawer />

      {/* Crisp light toast stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl px-4 py-3 text-xs font-semibold shadow-lg border flex items-center justify-between gap-3 ${
                t.variant === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : t.variant === 'info'
                  ? 'bg-white border-slate-200 text-slate-800'
                  : 'bg-blue-600 border-blue-700 text-white'
              }`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-75 hover:opacity-100 shrink-0"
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

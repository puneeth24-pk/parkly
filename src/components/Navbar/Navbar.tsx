import { Bell, ChevronDown, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useParkly } from '../../context/ParklyContext';
import type { PageId, UserRole } from '../../types';

const ROLE_DASHBOARD: Record<UserRole, { page: PageId; label: string }> = {
  customer: { page: 'customer-dashboard', label: 'My Bookings' },
  owner: { page: 'owner-dashboard', label: 'Owner Portal' },
  fleet: { page: 'fleet-dashboard', label: 'Fleet Console' },
  admin: { page: 'admin-dashboard', label: 'Admin Console' },
};

export function Navbar() {
  const {
    activePage,
    navigate,
    currentUser,
    logout,
    unreadCount,
    notificationsOpen,
    setNotificationsOpen,
  } = useParkly();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const dashboardTarget = currentUser
    ? ROLE_DASHBOARD[currentUser.role]
    : { page: 'owner-dashboard' as PageId, label: 'Owner Portal' };

  const primaryBtn = (id: PageId, label: string, tone: 'neutral' | 'blue' | 'purple' = 'neutral') => {
    const active =
      activePage === id ||
      (id === 'cities' && activePage === 'explore') ||
      (id === 'highways' && activePage === 'highway-services');

    if (tone === 'blue') {
      return (
        <button
          key={id}
          type="button"
          onClick={() => navigate(id)}
          className={`px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap shrink-0 border ${
            active
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
          }`}
        >
          {label}
        </button>
      );
    }

    if (tone === 'purple') {
      return (
        <button
          key={id}
          type="button"
          onClick={() => navigate(id)}
          className={`px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap shrink-0 border ${
            active
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
          }`}
        >
          {label}
        </button>
      );
    }

    return (
      <button
        key={id}
        type="button"
        onClick={() => navigate(id)}
        className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
          active ? 'text-blue-700 bg-slate-100' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500 text-white font-extrabold text-sm flex items-center justify-center shadow-sm">
            P
          </span>
          <span className="text-xl font-extrabold tracking-tight text-slate-900 font-display">
            Parkly
          </span>
        </button>

        {/* Distinct Main Navigation */}
        <nav className="hidden lg:flex items-center gap-2" aria-label="Main navigation">
          {primaryBtn('home', 'Home')}
          {primaryBtn('cities', 'Cities', 'blue')}
          {primaryBtn('highways', 'Highways', 'purple')}
          {primaryBtn('mobility-hub', '3D Hub')}
          {primaryBtn('list-space', 'List Your Space')}
          <button
            type="button"
            onClick={() => navigate(dashboardTarget.page)}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activePage === dashboardTarget.page
                ? 'text-pink-700 bg-pink-50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {dashboardTarget.label}
          </button>
        </nav>

        {/* Account & Notifications */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            aria-label="Open notifications"
            className="relative w-9 h-9 rounded-full border border-slate-200 hover:border-slate-300 bg-white flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors shrink-0"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-pink-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {currentUser ? (
            <div ref={accountRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                className="h-9 pl-2 pr-3 rounded-full border border-slate-200 hover:border-blue-300 bg-white text-sm text-slate-800 flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-white text-xs font-bold flex items-center justify-center">
                  {currentUser.name.charAt(0)}
                </span>
                <span className="max-w-[110px] truncate font-medium">
                  {currentUser.name.split(' ')[0]}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-50">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{currentUser.name}</p>
                    <p className="text-xs text-slate-500 truncate capitalize">
                      {currentUser.role} · {currentUser.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('profile');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2"
                  >
                    <UserIcon className="w-4 h-4 text-slate-400" /> Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('customer-dashboard');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded-lg"
                  >
                    Customer Bookings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('owner-dashboard');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-purple-50 hover:text-purple-700 rounded-lg"
                  >
                    Owner Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('fleet-dashboard');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                  >
                    Fleet Console
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('admin-dashboard');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                  >
                    Admin Console
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      logout();
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="hidden sm:inline-flex items-center justify-center h-9 px-4 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-blue-600 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className="lg:hidden w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-700"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          <div className="grid grid-cols-2 gap-2 pb-2">
            <button
              type="button"
              onClick={() => {
                navigate('cities');
                setMobileOpen(false);
              }}
              className="py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Cities
            </button>
            <button
              type="button"
              onClick={() => {
                navigate('highways');
                setMobileOpen(false);
              }}
              className="py-2.5 rounded-xl bg-purple-600 text-white text-sm font-semibold"
            >
              Highways
            </button>
          </div>
          {([
            ['home', 'Home'],
            ['explore', 'All Parking'],
            ['list-space', 'List Your Space'],
            ['owner-dashboard', 'Owner Portal'],
            ['customer-dashboard', 'My Bookings'],
            ['fleet-dashboard', 'Fleet Console'],
            ['admin-dashboard', 'Admin Console'],
          ] as Array<[PageId, string]>).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                navigate(id);
                setMobileOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                activePage === id
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    navigate('profile');
                    setMobileOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-800"
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-50 text-sm font-medium text-rose-700"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  navigate('auth');
                  setMobileOpen(false);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
              >
                Sign In / Owner Login
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

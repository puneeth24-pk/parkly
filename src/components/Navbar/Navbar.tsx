import { Bell, ChevronDown, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useParkly } from '../../context/ParklyContext';
import type { PageId, UserRole } from '../../types';

const ROLE_DASHBOARD: Record<UserRole, { page: PageId; label: string }> = {
  customer: { page: 'customer-dashboard', label: 'Customer Dashboard' },
  owner: { page: 'owner-dashboard', label: 'Owner Dashboard' },
  fleet: { page: 'fleet-dashboard', label: 'Fleet Dashboard' },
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

  const navItems: Array<{ id: PageId; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'explore', label: 'Explore' },
    { id: 'list-space', label: 'List Space' },
    { id: 'mobility-hub', label: '3D Hub' },
    { id: 'highway-services', label: 'Services' },
    { id: 'fleet-dashboard', label: 'Fleet' },
  ];

  const isActive = (id: PageId) => {
    if (id === 'explore' && (activePage === 'parking-details' || activePage === 'booking')) return true;
    return activePage === id;
  };

  const dashboardTarget = currentUser ? ROLE_DASHBOARD[currentUser.role] : { page: 'owner-dashboard' as PageId, label: 'Dashboard' };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070B14]/92 backdrop-blur-md">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="text-xl font-extrabold tracking-tight text-white hover:text-[#22E58B] transition-colors whitespace-nowrap shrink-0 font-display"
        >
          PARKLY
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                isActive(item.id)
                  ? 'text-[#22E58B]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
              {isActive(item.id) && (
                <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#22E58B]" />
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={() => navigate(dashboardTarget.page)}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
              activePage.includes('dashboard') && activePage !== 'fleet-dashboard'
                ? 'text-[#22E58B]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Dashboard
            {activePage.includes('dashboard') && activePage !== 'fleet-dashboard' && (
              <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#22E58B]" />
            )}
          </button>
        </nav>

        {/* Zone 3: Account action & notifications */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            aria-label="Open notifications"
            className="relative w-10 h-10 rounded-lg border border-white/10 hover:border-white/25 flex items-center justify-center text-slate-300 hover:text-white transition-colors shrink-0"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#22E58B] text-[#05130C] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {currentUser ? (
            <div ref={accountRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                className="h-10 px-3 rounded-lg border border-white/15 hover:border-white/30 bg-[#0F172A] text-sm text-white flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <span className="w-6 h-6 rounded-md bg-[#22E58B]/15 text-[#22E58B] text-xs font-bold flex items-center justify-center">
                  {currentUser.name.charAt(0)}
                </span>
                <span className="max-w-[110px] truncate">{currentUser.name.split(' ')[0]}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl bg-[#0F172A] border border-white/15 shadow-2xl p-2 z-50">
                  <div className="px-3 py-2 border-b border-white/10 mb-1">
                    <p className="text-sm font-semibold text-white truncate">{currentUser.name}</p>
                    <p className="text-xs text-slate-400 truncate capitalize">
                      {currentUser.role} account · {currentUser.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('profile');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5 rounded-lg flex items-center gap-2"
                  >
                    <UserIcon className="w-4 h-4 text-slate-400" /> Profile &amp; Preferences
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('customer-dashboard');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5 rounded-lg"
                  >
                    Customer Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('owner-dashboard');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5 rounded-lg"
                  >
                    Owner Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('fleet-dashboard');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5 rounded-lg"
                  >
                    Fleet Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('admin-dashboard');
                      setAccountOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5 rounded-lg"
                  >
                    Admin Console
                  </button>
                  <div className="my-1 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      logout();
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-rose-400 hover:bg-rose-500/10 rounded-lg flex items-center gap-2"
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
              className="hidden sm:inline-flex items-center justify-center h-10 px-4 rounded-lg bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className="lg:hidden w-10 h-10 rounded-lg border border-white/10 flex items-center justify-center text-slate-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0A101E] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                navigate(item.id);
                setMobileOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                isActive(item.id)
                  ? 'bg-[#22E58B]/15 text-[#22E58B]'
                  : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              navigate(dashboardTarget.page);
              setMobileOpen(false);
            }}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/5"
          >
            {dashboardTarget.label}
          </button>
          <div className="pt-2 border-t border-white/10 flex items-center gap-2">
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    navigate('profile');
                    setMobileOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-lg border border-white/15 text-sm text-white"
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-lg bg-rose-500/15 text-sm text-rose-300"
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
                className="w-full py-2.5 rounded-lg bg-[#22E58B] text-[#05130C] text-sm font-semibold"
              >
                Login / Register
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

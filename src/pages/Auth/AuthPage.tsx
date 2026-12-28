import { FormEvent, useState } from 'react';
import { useParkly } from '../../context/ParklyContext';
import type { UserRole } from '../../types';

export function AuthPage() {
  const { backendMode, adminConfigured, loginDemo, loginWithEmail, registerUser, setupAdminAccount } =
    useParkly();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('owner@parkly.demo');
  const [password, setPassword] = useState('demo1234');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [city, setCity] = useState('Bengaluru');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState<UserRole>('owner');
  const [adminEmail, setAdminEmail] = useState('admin@parkly.demo');
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await loginWithEmail(email, password);
        if (!res.ok) setError(res.error ?? 'Sign-in failed.');
      } else {
        if (!name.trim() || !email.trim() || !phone.trim() || (backendMode === 'mongodb' && password.length < 6)) {
          setError('Please complete name, email, phone, and a password (6+ characters).');
          return;
        }
        const res = await registerUser({ name, email, password, phone, role, city, company });
        if (!res.ok) setError(res.error ?? 'Registration failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSetup = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (adminPassword.length < 8) {
      setError('Admin password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await setupAdminAccount({ email: adminEmail, password: adminPassword });
      if (!res.ok) setError(res.error ?? 'Admin setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 w-fit">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Create Account
          </button>
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? 'Sign in to Parkly' : 'Create your Parkly account'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Owners can upload and manage parking spaces; drivers can search and book slots.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {mode === 'register' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Full name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                >
                  <option value="owner">Parking Owner</option>
                  <option value="customer">Customer / Driver</option>
                  <option value="fleet">Fleet Operator</option>
                  {backendMode !== 'mongodb' && <option value="admin">Administrator</option>}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                >
                  <option value="Bengaluru">Bengaluru</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Tirupati">Tirupati</option>
                  <option value="Chennai">Chennai</option>
                </select>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
          {mode === 'register' && (role === 'owner' || role === 'fleet') && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Company (optional)</label>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-bold hover:from-blue-700 hover:to-purple-700 disabled:opacity-60"
          >
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {backendMode === 'mongodb' && !adminConfigured && (
          <form onSubmit={(e) => void handleAdminSetup(e)} className="pt-5 border-t border-slate-100 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">First-run admin setup</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="Admin email"
                className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm"
              />
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Min 8-char password"
                className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold"
            >
              Claim Admin Account
            </button>
          </form>
        )}
      </div>

      {/* Quick Demo Role Switcher */}
      <aside className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 border border-purple-100 p-6 space-y-4">
        <div>
          <p className="text-xs font-semibold text-purple-700 uppercase tracking-wider">
            Quick Demo Access
          </p>
          <h2 className="text-lg font-extrabold text-slate-900 mt-1">Jump in as any role</h2>
          <p className="text-xs text-slate-600 mt-1">
            One-click demo sign-in for testing every flow without typing a password.
          </p>
        </div>

        <div className="space-y-2.5">
          {([
            {
              role: 'owner' as const,
              name: 'Meenakshi Sundaram',
              badge: 'Owner',
              cls: 'bg-purple-100 text-purple-700',
              desc: 'Upload parking spaces, set prices, and manage bookings',
            },
            {
              role: 'customer' as const,
              name: 'Karthik Reddy',
              badge: 'Customer',
              cls: 'bg-blue-100 text-blue-700',
              desc: 'Search nearby spots, pick slots, and view receipts',
            },
            {
              role: 'fleet' as const,
              name: 'Vikramaditya Rao',
              badge: 'Fleet',
              cls: 'bg-pink-100 text-pink-700',
              desc: 'Book multiple truck & bus slots across highways',
            },
            ...(backendMode === 'mongodb'
              ? []
              : [
                  {
                    role: 'admin' as const,
                    name: 'Ananya Krishnan',
                    badge: 'Admin',
                    cls: 'bg-slate-200 text-slate-800',
                    desc: 'Review listings, manage users, and tune fees',
                  },
                ]),
          ]).map((acc) => (
            <button
              key={acc.role}
              type="button"
              onClick={() => loginDemo(acc.role)}
              className="w-full text-left p-4 rounded-2xl bg-white border border-white hover:border-purple-300 hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">{acc.name}</span>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${acc.cls}`}>
                  {acc.badge}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{acc.desc}</p>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}

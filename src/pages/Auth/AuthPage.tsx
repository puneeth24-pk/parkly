import { ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useParkly } from '../../context/ParklyContext';
import { getFirebaseStatus } from '../../services/firebase';
import type { UserRole } from '../../types';

export function AuthPage() {
  const {
    backendMode,
    adminConfigured,
    loginDemo,
    loginWithEmail,
    registerUser,
    setupAdminAccount,
  } = useParkly();
  const firebaseStatus = getFirebaseStatus();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('owner@parkly.demo');
  const [password, setPassword] = useState('demo1234');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [city, setCity] = useState('Bengaluru');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState<UserRole>('customer');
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
    <div className="max-w-[980px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Form */}
      <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0F172A] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2 p-1 rounded-xl bg-[#070B14] border border-white/10 w-fit">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'login' ? 'bg-[#22E58B] text-[#05130C]' : 'text-slate-300'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'register' ? 'bg-[#22E58B] text-[#05130C]' : 'text-slate-300'
            }`}
          >
            Create Account
          </button>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">
            {mode === 'login' ? 'Sign in to PARKLY' : 'Create your PARKLY account'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Storage: {backendMode === 'mongodb' ? 'Connected to MongoDB Atlas' : firebaseStatus.modeLabel}
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {mode === 'register' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Full name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Account role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                >
                  <option value="customer">Customer / Driver</option>
                  <option value="owner">Parking-Space Owner</option>
                  <option value="fleet">Fleet Operator</option>
                  {backendMode !== 'mongodb' && <option value="admin">Administrator</option>}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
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
            <label className="text-xs text-slate-400">Email address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
          </div>

          {mode === 'register' && (role === 'owner' || role === 'fleet') && (
            <div className="space-y-1">
              <label className="text-xs text-slate-400">Company / organization (optional)</label>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-bold hover:bg-[#18C978] transition-colors disabled:opacity-60"
          >
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Register & Continue'}
          </button>
        </form>

        {backendMode === 'mongodb' && !adminConfigured && (
          <form onSubmit={(e) => void handleAdminSetup(e)} className="pt-5 border-t border-white/10 space-y-3">
            <h2 className="text-sm font-semibold text-white">First-Run Administrator Setup</h2>
            <p className="text-xs text-slate-400">
              Set the initial admin password once to secure platform approvals and settings.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="Admin email"
                className="h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Min 8-char password"
                className="h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg border border-[#22E58B]/50 text-[#22E58B] text-xs font-semibold hover:bg-[#22E58B]/10"
            >
              Claim Admin Account
            </button>
          </form>
        )}
      </div>

      {/* Right: One-Click Demo Accounts */}
      <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0B1120] p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#22E58B] text-xs font-medium">
          <ShieldCheck className="w-4 h-4" /> Clearly Identified Demo Accounts
        </div>
        <h2 className="text-lg font-bold text-white">Explore Any Role Instantly</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          {backendMode === 'mongodb'
            ? 'Connected to MongoDB Atlas. Use a demo account to explore customer, owner, or fleet flows.'
            : 'Database secrets are not configured yet. Use these local demo accounts to explore each dashboard.'}
        </p>

        <div className="space-y-2.5">
          {([
            { role: 'customer', name: 'Karthik Reddy', desc: 'Search, book bays, view receipts & cancel reservations' },
            { role: 'owner', name: 'Meenakshi Sundaram', desc: 'Manage highway yards, tariffs, requests & revenue charts' },
            { role: 'fleet', name: 'Vikramaditya Rao', desc: 'Register trucks/buses, batch-book bays & track expenses' },
            ...(backendMode === 'mongodb'
              ? []
              : [{ role: 'admin' as const, name: 'Ananya Krishnan', desc: 'Approve listings, handle reports, manage users & fees' }]),
          ] as const).map((acc) => (
            <button
              key={acc.role}
              type="button"
              onClick={() => loginDemo(acc.role)}
              className="w-full text-left p-3.5 rounded-xl border border-white/10 bg-[#0F172A] hover:border-[#22E58B]/60 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">{acc.name}</span>
                <span className="text-[11px] font-medium capitalize text-[#22E58B]">
                  {acc.role}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{acc.desc}</p>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}

import { Check, Flag, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useParkly } from '../../context/ParklyContext';
import { ADMIN_PLATFORM_SERIES } from '../../data/seedData';
import { formatCurrency } from '../../services/googleMaps';
import type { UserRole } from '../../types';

export function AdminDashboardPage() {
  const {
    users,
    listings,
    bookings,
    fleetVehicles,
    platformSettings,
    updatePlatformSettings,
    approveListing,
    dismissReport,
    updateUserStatus,
    updateUserRole,
  } = useParkly();

  const [tab, setTab] = useState<'overview' | 'listings' | 'users' | 'bookings' | 'settings'>('overview');

  const pendingListings = listings.filter((l) => l.approvalStatus === 'pending');
  const reportedListings = listings.filter((l) => l.reported);
  const totalGmv = bookings.reduce((s, b) => s + b.totalAmount, 0);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <p className="text-xs font-medium text-[#22E58B]">Platform Governance</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
          Administrator Console
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Monitor bookings, verify newly listed parking yards, manage accounts, and tune platform fees.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Registered Users', value: users.length + 4856 },
          { label: 'Parking Providers', value: users.filter((u) => u.role === 'owner').length + 142 },
          { label: 'Parking Locations', value: listings.length },
          { label: 'Pending Reviews', value: pendingListings.length, warn: pendingListings.length > 0 },
          { label: 'Fleet Vehicles', value: fleetVehicles.length },
          { label: 'Sample GMV', value: formatCurrency(1980000 + totalGmv), accent: true },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
            <div className="text-xs text-slate-400">{k.label}</div>
            <div
              className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                k.accent ? 'text-[#22E58B]' : k.warn ? 'text-amber-300' : 'text-white'
              }`}
            >
              {k.value}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto p-1 rounded-xl bg-[#0F172A] border border-white/10 w-fit max-w-full">
        {([
          ['overview', 'Overview'],
          ['listings', `Listings (${pendingListings.length + reportedListings.length} alerts)`],
          ['users', 'Users'],
          ['bookings', 'Bookings'],
          ['settings', 'Settings'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              tab === id ? 'bg-[#22E58B] text-[#05130C] font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3">
            <h2 className="text-base font-semibold text-white">Platform Transaction Volume (Sample)</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ADMIN_PLATFORM_SERIES}>
                  <defs>
                    <linearGradient id="adminGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} />
                  <Tooltip
                    contentStyle={{ background: '#09101F', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10 }}
                    formatter={(v) => [formatCurrency(Number(v ?? 0)), 'GMV']}
                  />
                  <Area type="monotone" dataKey="gmv" stroke="#38BDF8" strokeWidth={2.5} fill="url(#adminGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3">
            <h2 className="text-base font-semibold text-white">Popular Corridor Hubs</h2>
            <div className="divide-y divide-white/5 text-xs">
              {listings.slice(0, 5).map((l) => (
                <div key={l.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-white truncate">{l.name}</p>
                    <p className="text-slate-400">{l.city} · {l.highway}</p>
                  </div>
                  <span className="font-mono text-[#22E58B] shrink-0">{l.rating.toFixed(1)} ★</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'listings' && (
        <div className="space-y-6">
          {reportedListings.length > 0 && (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-5 space-y-3">
              <h2 className="text-base font-semibold text-amber-200 flex items-center gap-2">
                <Flag className="w-4 h-4" /> Reported Listings
              </h2>
              {reportedListings.map((l) => (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-2 border-t border-white/10 text-xs">
                  <div>
                    <p className="font-semibold text-white">{l.name} ({l.city})</p>
                    <p className="text-amber-200/80">{l.reportReason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissReport(l.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#22E58B] text-[#05130C] font-semibold"
                  >
                    Mark Resolved
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-white/10 bg-[#0F172A] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10">
              <h2 className="text-base font-semibold text-white">All Parking Listings Review Queue</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[680px]">
                <thead className="border-b border-white/10 text-slate-400">
                  <tr>
                    <th className="py-3 px-5 font-medium">Hub Name</th>
                    <th className="py-3 px-4 font-medium">Owner</th>
                    <th className="py-3 px-4 font-medium text-right">Bays</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-5 font-medium text-right">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {listings.map((l) => (
                    <tr key={l.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-5 font-medium text-white">
                        {l.name}
                        <div className="text-slate-400 font-normal">{l.city} · {l.highway}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-300">{l.ownerName}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-white">{l.totalCapacity}</td>
                      <td className="py-3 px-4 capitalize text-slate-200">{l.approvalStatus}</td>
                      <td className="py-3 px-5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => approveListing(l.id, 'approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#22E58B]/15 text-[#22E58B] hover:bg-[#22E58B] hover:text-[#05130C]"
                        >
                          <Check className="w-3 h-3" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => approveListing(l.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/15 text-rose-300 hover:bg-rose-500 hover:text-white"
                        >
                          <X className="w-3 h-3" /> Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[650px]">
              <thead className="border-b border-white/10 text-slate-400">
                <tr>
                  <th className="py-3 px-5 font-medium">Name &amp; Email</th>
                  <th className="py-3 px-4 font-medium">City</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3.5 px-5 text-white font-medium">
                      {u.name}
                      <div className="text-slate-400 font-normal">{u.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">{u.city}</td>
                    <td className="py-3.5 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                        className="h-7 px-2 rounded bg-[#070B14] border border-white/15 text-xs text-white capitalize"
                      >
                        <option value="customer">customer</option>
                        <option value="owner">owner</option>
                        <option value="fleet">fleet</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-300">{u.status}</td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => updateUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active')}
                        className="text-xs text-[#22E58B] hover:underline"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="border-b border-white/10 text-slate-400">
                <tr>
                  <th className="py-3 px-5 font-medium">ID</th>
                  <th className="py-3 px-4 font-medium">Hub</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium text-right">Total</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-5 font-mono text-white">{b.id}</td>
                    <td className="py-3 px-4 text-slate-200">{b.parkingName}</td>
                    <td className="py-3 px-4 text-slate-300">{b.customerName}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#22E58B]">
                      {formatCurrency(b.totalAmount)}
                    </td>
                    <td className="py-3 px-5 capitalize text-slate-300">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-6 max-w-xl space-y-5">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#22E58B]" /> Platform Configuration
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-slate-400">Service fee (%)</label>
              <input
                type="number"
                min={0}
                max={25}
                value={platformSettings.serviceFeePercent}
                onChange={(e) => updatePlatformSettings({ serviceFeePercent: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-400">GST rate (%)</label>
              <input
                type="number"
                min={0}
                max={28}
                value={platformSettings.gstPercent}
                onChange={(e) => updatePlatformSettings({ gstPercent: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-400">Default free cancellation window (hrs)</label>
              <input
                type="number"
                min={1}
                max={24}
                value={platformSettings.defaultCancellationHours}
                onChange={(e) => updatePlatformSettings({ defaultCancellationHours: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white font-mono"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={platformSettings.autoApproveVerifiedOwners}
              onChange={(e) => updatePlatformSettings({ autoApproveVerifiedOwners: e.target.checked })}
              className="accent-[#22E58B]"
            />
            Auto-approve listings submitted by verified owners
          </label>
        </div>
      )}
    </div>
  );
}

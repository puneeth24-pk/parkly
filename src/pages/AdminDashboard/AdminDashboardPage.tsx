import { Check, Flag, X } from 'lucide-react';
import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useParkly } from '../../context/ParklyContext';
import { ADMIN_PLATFORM_SERIES } from '../../data/seedData';
import { formatCurrency } from '../../services/googleMaps';
import type { UserRole } from '../../types';

export function AdminDashboardPage() {
  const { users, listings, bookings, fleetVehicles, platformSettings, updatePlatformSettings, approveListing, dismissReport, updateUserStatus, updateUserRole } = useParkly();
  const [tab, setTab] = useState<'overview' | 'listings' | 'users' | 'bookings' | 'settings'>('overview');

  const pendingListings = listings.filter((l) => l.approvalStatus === 'pending');
  const reportedListings = listings.filter((l) => l.reported);
  const totalGmv = bookings.reduce((s, b) => s + b.totalAmount, 0);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <p className="text-xs font-semibold text-purple-700 uppercase tracking-wider">Admin Console</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Platform overview</h1>
        <p className="text-sm text-slate-500 mt-1">Approve listings, manage users, and adjust platform fees.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Users', value: users.length + 4856, tone: 'text-slate-900' },
          { label: 'Owners', value: users.filter((u) => u.role === 'owner').length + 142, tone: 'text-purple-700' },
          { label: 'Locations', value: listings.length, tone: 'text-blue-700' },
          { label: 'Pending', value: pendingListings.length, tone: pendingListings.length > 0 ? 'text-pink-600' : 'text-slate-900' },
          { label: 'Fleet', value: fleetVehicles.length, tone: 'text-slate-900' },
          { label: 'GMV (sample)', value: formatCurrency(1980000 + totalGmv), tone: 'text-blue-700' },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="text-xs text-slate-500">{k.label}</div>
            <div className={`text-2xl font-extrabold mt-1 tabular-nums ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-1 overflow-x-auto p-1 rounded-full bg-white border border-slate-200 w-fit max-w-full shadow-xs">
        {([
          ['overview', 'Overview'],
          ['listings', `Listings (${pendingListings.length + reportedListings.length})`],
          ['users', 'Users'],
          ['bookings', 'Bookings'],
          ['settings', 'Settings'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
              tab === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-slate-900">Transaction volume (sample)</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ADMIN_PLATFORM_SERIES}>
                  <defs>
                    <linearGradient id="adminGradLight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#db2777" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} />
                  <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} formatter={(v) => [formatCurrency(Number(v ?? 0)), 'GMV']} />
                  <Area type="monotone" dataKey="gmv" stroke="#2563eb" strokeWidth={2.5} fill="url(#adminGradLight)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-slate-900">Top hubs</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {listings.slice(0, 5).map((l) => (
                <div key={l.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{l.name}</p>
                    <p className="text-slate-500">{l.city} · {l.highway}</p>
                  </div>
                  <span className="font-bold text-purple-700 shrink-0">{l.rating.toFixed(1)} ★</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'listings' && (
        <div className="space-y-5">
          {reportedListings.length > 0 && (
            <div className="rounded-2xl border border-pink-200 bg-pink-50 p-5 space-y-3">
              <h2 className="text-sm font-bold text-pink-800 flex items-center gap-2">
                <Flag className="w-4 h-4" /> Reported listings
              </h2>
              {reportedListings.map((l) => (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-pink-200/60 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{l.name} ({l.city})</p>
                    <p className="text-pink-700">{l.reportReason}</p>
                  </div>
                  <button type="button" onClick={() => dismissReport(l.id)} className="px-3.5 py-1.5 rounded-full bg-pink-600 text-white font-semibold">
                    Mark Resolved
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[680px]">
                <thead className="border-b border-slate-100 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="py-3 px-5">Place</th>
                    <th className="py-3 px-4">Owner</th>
                    <th className="py-3 px-4 text-right">Slots</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {listings.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="py-3 px-5 font-semibold text-slate-900">{l.name}<div className="text-slate-500 font-normal">{l.city} · {l.highway}</div></td>
                      <td className="py-3 px-4 text-slate-600">{l.ownerName}</td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">{l.totalCapacity}</td>
                      <td className="py-3 px-4 capitalize text-slate-700">{l.approvalStatus}</td>
                      <td className="py-3 px-5 text-right space-x-2 whitespace-nowrap">
                        <button type="button" onClick={() => approveListing(l.id, 'approved')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold hover:bg-blue-600 hover:text-white">
                          <Check className="w-3 h-3" /> Approve
                        </button>
                        <button type="button" onClick={() => approveListing(l.id, 'rejected')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 font-semibold hover:bg-rose-600 hover:text-white">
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
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[650px]">
              <thead className="border-b border-slate-100 bg-slate-50 text-slate-500">
                <tr>
                  <th className="py-3 px-5">User</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-5 font-semibold text-slate-900">{u.name}<div className="text-slate-500 font-normal">{u.email}</div></td>
                    <td className="py-3 px-4 text-slate-600">{u.city}</td>
                    <td className="py-3 px-4">
                      <select value={u.role} onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)} className="h-8 px-2 rounded-lg bg-slate-50 border border-slate-200 capitalize">
                        <option value="customer">customer</option>
                        <option value="owner">owner</option>
                        <option value="fleet">fleet</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-700">{u.status}</td>
                    <td className="py-3 px-5 text-right">
                      <button type="button" onClick={() => updateUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active')} className="font-semibold text-purple-700 hover:underline">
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
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="border-b border-slate-100 bg-slate-50 text-slate-500">
                <tr>
                  <th className="py-3 px-5">ID</th>
                  <th className="py-3 px-4">Place</th>
                  <th className="py-3 px-4">Driver</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-5 font-mono font-bold text-slate-900">{b.id}</td>
                    <td className="py-3 px-4 text-slate-700">{b.parkingName}</td>
                    <td className="py-3 px-4 text-slate-600">{b.customerName}</td>
                    <td className="py-3 px-4 text-right font-semibold text-blue-700">{formatCurrency(b.totalAmount)}</td>
                    <td className="py-3 px-5 capitalize text-slate-700">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 max-w-xl shadow-xs space-y-5">
          <h2 className="text-base font-bold text-slate-900">Platform fee settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Service fee (%)</label>
              <input type="number" min={0} max={25} value={platformSettings.serviceFeePercent} onChange={(e) => updatePlatformSettings({ serviceFeePercent: Number(e.target.value) })} className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">GST (%)</label>
              <input type="number" min={0} max={28} value={platformSettings.gstPercent} onChange={(e) => updatePlatformSettings({ gstPercent: Number(e.target.value) })} className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Free cancellation (hrs)</label>
              <input type="number" min={1} max={24} value={platformSettings.defaultCancellationHours} onChange={(e) => updatePlatformSettings({ defaultCancellationHours: Number(e.target.value) })} className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold" />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" checked={platformSettings.autoApproveVerifiedOwners} onChange={(e) => updatePlatformSettings({ autoApproveVerifiedOwners: e.target.checked })} className="accent-purple-600" />
            Auto-approve verified owner listings
          </label>
        </div>
      )}
    </div>
  );
}

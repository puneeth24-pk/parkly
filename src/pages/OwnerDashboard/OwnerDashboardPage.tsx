import { Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useParkly } from '../../context/ParklyContext';
import { OWNER_REVENUE_SERIES } from '../../data/seedData';
import { formatCurrency } from '../../services/googleMaps';
import type { ParkingListing } from '../../types';

export function OwnerDashboardPage() {
  const {
    listings,
    bookings,
    currentUser,
    updateListing,
    deleteListing,
    updateBookingStatus,
    navigate,
    loginDemo,
  } = useParkly();

  const [editing, setEditing] = useState<ParkingListing | null>(null);
  const [editHourly, setEditHourly] = useState(0);
  const [editDaily, setEditDaily] = useState(0);
  const [editAvailable, setEditAvailable] = useState(0);
  const [editPaused, setEditPaused] = useState(false);

  const ownerListings = useMemo(() => {
    if (currentUser?.role === 'owner') {
      const mine = listings.filter((l) => l.ownerId === currentUser.id);
      return mine.length > 0 ? mine : listings.slice(0, 4);
    }
    return listings.filter((l) => l.ownerId === 'user-owner');
  }, [listings, currentUser]);

  const ownerListingIds = useMemo(
    () => new Set(ownerListings.map((l) => l.id)),
    [ownerListings]
  );

  const ownerBookings = useMemo(
    () => bookings.filter((b) => ownerListingIds.has(b.parkingId)),
    [bookings, ownerListingIds]
  );

  const totalCap = ownerListings.reduce((s, l) => s + l.totalCapacity, 0);
  const openCap = ownerListings.reduce((s, l) => s + l.availableSpaces, 0);
  const occupiedCap = Math.max(0, totalCap - openCap);
  const liveBookingRevenue = ownerBookings
    .filter((b) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((s, b) => s + b.subtotal, 0);

  const openEdit = (l: ParkingListing) => {
    setEditing(l);
    setEditHourly(l.pricing.hourly);
    setEditDaily(l.pricing.daily);
    setEditAvailable(l.availableSpaces);
    setEditPaused(l.temporaryUnavailable);
  };

  const saveEdit = () => {
    if (!editing) return;
    updateListing(editing.id, {
      pricing: { ...editing.pricing, hourly: editHourly, daily: editDaily },
      availableSpaces: Math.min(editing.totalCapacity, Math.max(0, editAvailable)),
      temporaryUnavailable: editPaused,
    });
    setEditing(null);
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-purple-700 uppercase tracking-wider">
            Owner Portal
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Manage your spaces &amp; earnings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Upload new parking places, update slot counts and pricing, and approve customer bookings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!currentUser && (
            <button
              type="button"
              onClick={() => loginDemo('owner')}
              className="px-4 py-2.5 rounded-full border border-purple-200 bg-purple-50 text-purple-700 text-sm font-semibold hover:bg-purple-100"
            >
              Sign in as Demo Owner
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('list-space')}
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-purple-700 inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Upload New Place
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Listed Places', value: ownerListings.length, tone: 'text-slate-900' },
          { label: 'Total Slots', value: totalCap, tone: 'text-slate-900' },
          { label: 'Occupied', value: occupiedCap, tone: 'text-pink-600' },
          { label: 'Open Slots', value: openCap, tone: 'text-blue-600' },
          { label: 'Bookings', value: ownerBookings.length, tone: 'text-purple-600' },
          {
            label: 'Monthly Earnings',
            value: formatCurrency(274600 + liveBookingRevenue),
            tone: 'text-blue-700',
          },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="text-xs font-medium text-slate-500">{k.label}</div>
            <div className={`text-2xl font-extrabold tabular-nums mt-1 ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Revenue trend (sample)</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
              +14.9% MoM
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={OWNER_REVENUE_SERIES}>
                <defs>
                  <linearGradient id="revGradLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }}
                  formatter={(value) => [formatCurrency(Number(value ?? 0)), 'Revenue']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#7c3aed" strokeWidth={2.5} fill="url(#revGradLight)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-slate-900">Monthly bookings</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={OWNER_REVENUE_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }}
                />
                <Bar dataKey="bookings" fill="#2563eb" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Listings Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Your uploaded parking places</h2>
          <button
            type="button"
            onClick={() => navigate('list-space')}
            className="text-xs font-semibold text-purple-700 hover:underline"
          >
            + Add another
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[680px]">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-5 font-semibold">Place</th>
                <th className="py-3 px-4 font-semibold">Area / Highway</th>
                <th className="py-3 px-4 font-semibold text-right">Slots Open</th>
                <th className="py-3 px-4 font-semibold text-right">Hourly / Daily</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {ownerListings.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-semibold text-slate-900">
                    <button
                      type="button"
                      onClick={() => navigate('parking-details', { parkingId: l.id })}
                      className="hover:text-blue-600 text-left"
                    >
                      {l.name}
                    </button>
                    <div className="text-slate-500 font-normal">{l.city}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{l.highway}</td>
                  <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-blue-700">
                    {l.availableSpaces} / {l.totalCapacity}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-slate-900">
                    {formatCurrency(l.pricing.hourly)} / {formatCurrency(l.pricing.daily)}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                        l.temporaryUnavailable
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {l.temporaryUnavailable ? 'Paused' : l.approvalStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(l)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 font-medium"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteListing(l.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-medium"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bookings */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Customer bookings &amp; requests</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[700px]">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-5 font-semibold">Booking ID</th>
                <th className="py-3 px-4 font-semibold">Driver</th>
                <th className="py-3 px-4 font-semibold">Vehicle &amp; Slot</th>
                <th className="py-3 px-4 font-semibold text-right">Amount</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {ownerBookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-mono font-semibold text-slate-900">{b.id}</td>
                  <td className="py-3.5 px-4 text-slate-800">
                    {b.customerName}
                    <div className="text-slate-500">{b.customerPhone}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">
                    {b.vehicleNumber} · {b.slotLabels.join(', ')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-purple-700">
                    {formatCurrency(b.subtotal)}
                  </td>
                  <td className="py-3.5 px-4 capitalize text-slate-700 font-medium">{b.status}</td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-2">
                    {b.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(b.id, 'confirmed')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold"
                        >
                          <Check className="w-3 h-3" /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(b.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 font-semibold"
                        >
                          <X className="w-3 h-3" /> Reject
                        </button>
                      </>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Edit {editing.name}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Hourly price (₹)</label>
                <input
                  type="number"
                  value={editHourly}
                  onChange={(e) => setEditHourly(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Daily price (₹)</label>
                <input
                  type="number"
                  value={editDaily}
                  onChange={(e) => setEditDaily(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold"
                />
              </div>
              <div className="space-y-1 col-span-2">
                <label className="text-xs font-medium text-slate-600">
                  Available slots (max {editing.totalCapacity})
                </label>
                <input
                  type="number"
                  min={0}
                  max={editing.totalCapacity}
                  value={editAvailable}
                  onChange={(e) => setEditAvailable(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editPaused}
                onChange={(e) => setEditPaused(e.target.checked)}
                className="accent-purple-600"
              />
              Pause listing temporarily
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                Save Updates
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

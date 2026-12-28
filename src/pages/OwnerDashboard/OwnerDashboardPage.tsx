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
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#22E58B]">Parking-Space Owner Portal</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Owner Operations &amp; Earnings
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage highway spaces, adjust hourly tariffs, update bay counts, and respond to booking requests.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('list-space')}
          className="px-4 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978] inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" /> Add Parking Location
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Listed Spaces', value: ownerListings.length },
          { label: 'Total Capacity', value: totalCap },
          { label: 'Occupied Bays', value: occupiedCap },
          { label: 'Available Bays', value: openCap, accent: true },
          { label: 'Active Bookings', value: ownerBookings.length },
          { label: 'Monthly Revenue', value: formatCurrency(274600 + liveBookingRevenue), accent: true },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
            <div className="text-xs text-slate-400">{k.label}</div>
            <div
              className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                k.accent ? 'text-[#22E58B]' : 'text-white'
              }`}
            >
              {k.value}
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Revenue Trend (6 Months, Sample)</h2>
            <span className="text-xs font-mono text-[#22E58B]">+14.9% MoM</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={OWNER_REVENUE_SERIES}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22E58B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22E58B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ background: '#09101F', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10 }}
                  formatter={(value) => [formatCurrency(Number(value ?? 0)), 'Revenue']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#22E58B" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3">
          <h2 className="text-base font-semibold text-white">Bookings Volume</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={OWNER_REVENUE_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: '#09101F', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10 }}
                />
                <Bar dataKey="bookings" fill="#38BDF8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Listings Table */}
      <div className="rounded-2xl border border-white/10 bg-[#0F172A] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10">
          <h2 className="text-base font-semibold text-white">Your Listed Parking Locations</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[680px]">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="py-3 px-5 font-medium">Location</th>
                <th className="py-3 px-4 font-medium">Highway</th>
                <th className="py-3 px-4 font-medium text-right">Bays Open</th>
                <th className="py-3 px-4 font-medium text-right">Hourly / Daily</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {ownerListings.map((l) => (
                <tr key={l.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 font-medium text-white">
                    <button
                      type="button"
                      onClick={() => navigate('parking-details', { parkingId: l.id })}
                      className="hover:text-[#22E58B] text-left"
                    >
                      {l.name}
                    </button>
                    <div className="text-slate-400 font-normal">{l.city}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">{l.highway}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#22E58B]">
                    {l.availableSpaces} / {l.totalCapacity}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                    {formatCurrency(l.pricing.hourly)} / {formatCurrency(l.pricing.daily)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">
                    {l.temporaryUnavailable ? 'Paused' : l.approvalStatus}
                  </td>
                  <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(l)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/15 text-slate-200 hover:border-[#22E58B]"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteListing(l.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/10"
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

      {/* Booking Requests & History */}
      <div className="rounded-2xl border border-white/10 bg-[#0F172A] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10">
          <h2 className="text-base font-semibold text-white">Reservations &amp; Incoming Requests</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[700px]">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="py-3 px-5 font-medium">Booking ID</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Vehicle / Bay</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {ownerBookings.map((b) => (
                <tr key={b.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 font-mono text-white">{b.id}</td>
                  <td className="py-3.5 px-4 text-slate-200">
                    {b.customerName}
                    <div className="text-slate-500">{b.customerPhone}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-300">
                    {b.vehicleNumber} · {b.slotLabels.join(', ')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#22E58B]">
                    {formatCurrency(b.subtotal)}
                  </td>
                  <td className="py-3.5 px-4 capitalize text-slate-200">{b.status}</td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-2">
                    {b.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(b.id, 'confirmed')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#22E58B] text-[#05130C] font-semibold"
                        >
                          <Check className="w-3 h-3" /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(b.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-500/40 text-rose-300"
                        >
                          <X className="w-3 h-3" /> Reject
                        </button>
                      </>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Listing Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-md rounded-2xl bg-[#0B1222] border border-white/15 p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Edit {editing.name}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Hourly price (₹)</label>
                <input
                  type="number"
                  value={editHourly}
                  onChange={(e) => setEditHourly(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Daily price (₹)</label>
                <input
                  type="number"
                  value={editDaily}
                  onChange={(e) => setEditDaily(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white font-mono"
                />
              </div>
              <div className="space-y-1 col-span-2">
                <label className="text-xs text-slate-400">Available spaces (max {editing.totalCapacity})</label>
                <input
                  type="number"
                  min={0}
                  max={editing.totalCapacity}
                  value={editAvailable}
                  onChange={(e) => setEditAvailable(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white font-mono"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={editPaused}
                onChange={(e) => setEditPaused(e.target.checked)}
                className="accent-[#22E58B]"
              />
              Pause listing (temporarily unavailable)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="px-4 py-2 rounded-lg bg-[#22E58B] text-[#05130C] text-xs font-semibold"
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

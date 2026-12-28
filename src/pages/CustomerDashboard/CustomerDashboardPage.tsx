import { ArrowRight, Calendar, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParkly } from '../../context/ParklyContext';
import { formatCurrency } from '../../services/googleMaps';

export function CustomerDashboardPage() {
  const { bookings, currentUser, updateBookingStatus, navigate } = useParkly();
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed' | 'cancelled'>('all');

  const myBookings = useMemo(() => {
    const base =
      currentUser?.role === 'customer'
        ? bookings.filter((b) => b.customerId === currentUser.id)
        : bookings.slice(0, 6);
    if (filter === 'upcoming') return base.filter((b) => b.status === 'confirmed' || b.status === 'pending');
    if (filter === 'completed') return base.filter((b) => b.status === 'completed');
    if (filter === 'cancelled') return base.filter((b) => b.status === 'cancelled' || b.status === 'rejected');
    return base;
  }, [bookings, currentUser, filter]);

  const totalSpent = myBookings
    .filter((b) => b.status !== 'cancelled' && b.status !== 'rejected')
    .reduce((s, b) => s + b.totalAmount, 0);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#22E58B]">Driver &amp; Traveller Portal</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            My Reservations &amp; Booking History
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track upcoming bays, inspect booking receipts, or cancel under the hub policy.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('explore')}
          className="px-4 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978] inline-flex items-center gap-2 self-start sm:self-auto"
        >
          Find Next Stop <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
          <div className="text-xs text-slate-400">Shown Reservations</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white mt-1">
            {myBookings.length}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
          <div className="text-xs text-slate-400">Active / Upcoming</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#22E58B] mt-1">
            {myBookings.filter((b) => b.status === 'confirmed' || b.status === 'pending').length}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
          <div className="text-xs text-slate-400">Total Spent (Demo)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white mt-1">
            {formatCurrency(totalSpent)}
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0F172A] border border-white/10 w-fit">
        {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
              filter === tab ? 'bg-[#22E58B] text-[#05130C] font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Booking cards */}
      {myBookings.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-10 text-center space-y-3">
          <Calendar className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm text-slate-300">No reservations found in this view.</p>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="px-4 py-2 rounded-lg bg-[#22E58B] text-[#05130C] text-xs font-semibold"
          >
            Book a Parking Bay
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myBookings.map((b) => (
            <article key={b.id} className="rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-[#22E58B]">{b.id}</p>
                  <h3 className="text-base font-semibold text-white mt-0.5">{b.parkingName}</h3>
                  <p className="text-xs text-slate-400">
                    {b.parkingCity} · {b.parkingHighway}
                  </p>
                </div>
                <span className="text-xs font-medium capitalize text-slate-200">{b.status}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums text-slate-300 pt-2 border-t border-white/10">
                <div>
                  <span className="font-sans text-slate-500 block">Vehicle</span>
                  {b.vehicleNumber}
                </div>
                <div>
                  <span className="font-sans text-slate-500 block">Bay(s)</span>
                  <span className="text-[#22E58B]">{b.slotLabels.join(', ')}</span>
                </div>
                <div>
                  <span className="font-sans text-slate-500 block">Arrival</span>
                  {b.arrivalTime.replace('T', ' ')}
                </div>
                <div>
                  <span className="font-sans text-slate-500 block">Total (Demo)</span>
                  <span className="text-white font-semibold">{formatCurrency(b.totalAmount)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => navigate('parking-details', { parkingId: b.parkingId })}
                  className="text-xs text-slate-300 hover:text-[#22E58B]"
                >
                  View Hub Details
                </button>
                {(b.status === 'confirmed' || b.status === 'pending') && (
                  <button
                    type="button"
                    onClick={() => updateBookingStatus(b.id, 'cancelled')}
                    className="text-xs text-rose-400 hover:text-rose-300 inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel (policy refund)
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

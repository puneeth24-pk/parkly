import { Calendar, XCircle } from 'lucide-react';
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
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">My Bookings</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Reservations &amp; history
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            View your booked slots, check arrival details, or cancel anytime.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('cities')}
          className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 self-start sm:self-auto"
        >
          Find Parking
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Total bookings</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{myBookings.length}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Active / upcoming</div>
          <div className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">
            {myBookings.filter((b) => b.status === 'confirmed' || b.status === 'pending').length}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Total spent (demo)</div>
          <div className="text-2xl font-extrabold text-purple-700 mt-1 tabular-nums">
            {formatCurrency(totalSpent)}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-full bg-white border border-slate-200 w-fit shadow-xs">
        {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
              filter === tab ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {myBookings.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600">No reservations found.</p>
          <button
            type="button"
            onClick={() => navigate('cities')}
            className="px-4 py-2 rounded-full bg-blue-600 text-white text-xs font-semibold"
          >
            Browse Parking
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myBookings.map((b) => (
            <article key={b.id} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-mono font-semibold text-blue-600">{b.id}</p>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{b.parkingName}</h3>
                  <p className="text-xs text-slate-500">
                    {b.parkingCity} · {b.parkingHighway}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold capitalize">
                  {b.status}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                <div>
                  <span className="text-slate-400 block">Vehicle</span>
                  <span className="font-mono font-semibold text-slate-900">{b.vehicleNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Slot(s)</span>
                  <span className="font-mono font-bold text-purple-700">{b.slotLabels.join(', ')}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Arrival</span>
                  <span className="text-slate-700">{b.arrivalTime.replace('T', ' ')}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Total</span>
                  <span className="font-bold text-slate-900">{formatCurrency(b.totalAmount)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => navigate('parking-details', { parkingId: b.parkingId })}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  View Place
                </button>
                {(b.status === 'confirmed' || b.status === 'pending') && (
                  <button
                    type="button"
                    onClick={() => updateBookingStatus(b.id, 'cancelled')}
                    className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel Booking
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

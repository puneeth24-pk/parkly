import { Plus, Trash2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useParkly } from '../../context/ParklyContext';
import { VEHICLE_TYPE_META } from '../../data/seedData';
import { formatCurrency } from '../../services/googleMaps';
import type { VehicleType } from '../../types';

const FLEET_EXPENSE_DATA = [
  { month: 'Jul', spend: 48200 },
  { month: 'Aug', spend: 54900 },
  { month: 'Sep', spend: 61400 },
  { month: 'Oct', spend: 58300 },
  { month: 'Nov', spend: 67800 },
  { month: 'Dec', spend: 74200 },
];

export function FleetDashboardPage() {
  const { fleetVehicles, addFleetVehicle, deleteFleetVehicle, listings, bookings, createBooking, currentUser, platformSettings, showToast } = useParkly();

  const [regNo, setRegNo] = useState('');
  const [type, setType] = useState<VehicleType>('truck');
  const [makeModel, setMakeModel] = useState('');
  const [capacity, setCapacity] = useState('25 Tons');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('+91 ');
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>([]);
  const [targetHubId, setTargetHubId] = useState(listings[0]?.id ?? '');
  const [batchArrival, setBatchArrival] = useState('2026-12-29T20:00');
  const [batchDeparture, setBatchDeparture] = useState('2026-12-30T08:00');

  const fleetBookings = useMemo(() => bookings.filter((b) => b.isFleetBooking || b.customerId === 'user-fleet'), [bookings]);

  const handleAddVehicle = (e: FormEvent) => {
    e.preventDefault();
    if (!regNo.trim() || !makeModel.trim() || !driverName.trim()) {
      showToast('Enter registration number, model, and driver name', 'error');
      return;
    }
    addFleetVehicle({
      ownerId: currentUser?.id ?? 'user-fleet',
      registrationNumber: regNo.trim().toUpperCase(),
      type,
      makeModel: makeModel.trim(),
      capacityTonsOrSeats: capacity.trim() || 'Standard',
      driverName: driverName.trim(),
      driverPhone: driverPhone.trim() || '+91 90000 00000',
      status: 'active',
    });
    setRegNo('');
    setMakeModel('');
    setDriverName('');
  };

  const handleBatchBook = () => {
    const hub = listings.find((l) => l.id === targetHubId);
    if (!hub || selectedVehicleIds.length === 0) {
      showToast('Select at least one vehicle and a destination hub', 'info');
      return;
    }
    const qty = selectedVehicleIds.length;
    const subtotal = (hub.pricing.overnight + hub.pricing.commercialSurcharge) * qty;
    const serviceFee = Math.round(subtotal * (platformSettings.serviceFeePercent / 100));
    const gst = Math.round((subtotal + serviceFee) * (platformSettings.gstPercent / 100));
    const labels = Array.from({ length: qty }, (_, i) => `FL-${String(i + 1).padStart(2, '0')}`);

    createBooking({
      parkingId: hub.id,
      parkingName: hub.name,
      parkingCity: hub.city,
      parkingHighway: hub.highway,
      ownerId: hub.ownerId,
      customerId: currentUser?.id ?? 'user-fleet',
      customerName: currentUser?.company || currentUser?.name || 'Commercial Fleet',
      customerPhone: currentUser?.phone || '+91 97011 88340',
      vehicleType: 'truck',
      vehicleNumber: `${qty} Fleet Vehicles`,
      slotLabels: labels,
      quantity: qty,
      arrivalTime: batchArrival,
      departureTime: batchDeparture,
      durationHours: 12,
      pricePerUnit: hub.pricing.overnight + hub.pricing.commercialSurcharge,
      subtotal,
      serviceFee,
      gst,
      totalAmount: subtotal + serviceFee + gst,
      status: 'confirmed',
      paymentMode: 'Demo Fleet Wallet',
      paymentStatus: 'demo-paid',
      isFleetBooking: true,
    });
    setSelectedVehicleIds([]);
  };

  const totalSpend = fleetBookings.filter((b) => b.status !== 'cancelled').reduce((s, b) => s + b.totalAmount, 0);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <p className="text-xs font-semibold text-pink-600 uppercase tracking-wider">Fleet Console</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
          Fleet vehicles &amp; group booking
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Add trucks and buses, reserve multiple highway bays together, and track monthly spend.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500">Vehicles</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{fleetVehicles.length}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500">Trucks &amp; Buses</div>
          <div className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">
            {fleetVehicles.filter((v) => v.type === 'truck' || v.type === 'bus').length}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500">Bookings</div>
          <div className="text-2xl font-extrabold text-purple-600 mt-1 tabular-nums">{fleetBookings.length}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500">Spend (demo)</div>
          <div className="text-2xl font-extrabold text-pink-600 mt-1 tabular-nums">{formatCurrency(totalSpend)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">Group bay reservation</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={targetHubId}
              onChange={(e) => setTargetHubId(e.target.value)}
              className="sm:col-span-2 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            >
              {listings.filter((l) => l.approvalStatus === 'approved').map((l) => (
                <option key={l.id} value={l.id}>{l.name} ({l.availableSpaces} open)</option>
              ))}
            </select>
            <input type="datetime-local" value={batchArrival} onChange={(e) => setBatchArrival(e.target.value)} className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
            <input type="datetime-local" value={batchDeparture} onChange={(e) => setBatchDeparture(e.target.value)} className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-semibold text-slate-600">{selectedVehicleIds.length} vehicle(s) checked</span>
            <button type="button" onClick={handleBatchBook} className="px-5 py-2 rounded-full bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700">
              Book Selected Bays
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-slate-900">Monthly spend (sample)</h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={FLEET_EXPENSE_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} formatter={(v) => [formatCurrency(Number(v ?? 0)), 'Spend']} />
                <Bar dataKey="spend" fill="#7c3aed" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <form onSubmit={handleAddVehicle} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
        <h2 className="text-base font-bold text-slate-900">Add fleet vehicle</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <input value={regNo} onChange={(e) => setRegNo(e.target.value)} placeholder="TS-09-AB-1234" className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono uppercase" />
          <select value={type} onChange={(e) => setType(e.target.value as VehicleType)} className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <option value="truck">Truck</option>
            <option value="bus">Bus</option>
            <option value="commercial">Van</option>
            <option value="car">Car</option>
          </select>
          <input value={makeModel} onChange={(e) => setMakeModel(e.target.value)} placeholder="Make & Model" className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
          <input value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="25 Tons" className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
          <input value={driverName} onChange={(e) => setDriverName(e.target.value)} placeholder="Driver Name" className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
          <div className="flex gap-2">
            <input value={driverPhone} onChange={(e) => setDriverPhone(e.target.value)} placeholder="Phone" className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
            <button type="submit" className="h-10 px-3 rounded-xl bg-blue-600 text-white hover:bg-blue-700 shrink-0" title="Add">
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="border-b border-slate-100 bg-slate-50 text-slate-500">
              <tr>
                <th className="py-3 px-4 w-10">Pick</th>
                <th className="py-3 px-4">Registration</th>
                <th className="py-3 px-4">Vehicle</th>
                <th className="py-3 px-4">Driver</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fleetVehicles.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <input
                      type="checkbox"
                      checked={selectedVehicleIds.includes(v.id)}
                      onChange={() => setSelectedVehicleIds((prev) => prev.includes(v.id) ? prev.filter((x) => x !== v.id) : [...prev, v.id])}
                      className="accent-purple-600"
                    />
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{v.registrationNumber}</td>
                  <td className="py-3 px-4 text-slate-700">{VEHICLE_TYPE_META[v.type].shortLabel} · {v.makeModel}</td>
                  <td className="py-3 px-4 text-slate-600">{v.driverName} · {v.driverPhone}</td>
                  <td className="py-3 px-4 capitalize text-blue-700 font-semibold">{v.status}</td>
                  <td className="py-3 px-5 text-right">
                    <button type="button" onClick={() => deleteFleetVehicle(v.id)} className="text-rose-600 hover:underline inline-flex items-center gap-1 font-medium">
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { Plus, Trash2, Truck } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
  const {
    fleetVehicles,
    addFleetVehicle,
    deleteFleetVehicle,
    listings,
    bookings,
    createBooking,
    currentUser,
    platformSettings,
    showToast,
  } = useParkly();

  const [regNo, setRegNo] = useState('');
  const [type, setType] = useState<VehicleType>('truck');
  const [makeModel, setMakeModel] = useState('');
  const [capacity, setCapacity] = useState('25 Tons');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('+91 ');

  // Multi-vehicle batch booking state
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>([]);
  const [targetHubId, setTargetHubId] = useState(listings[0]?.id ?? '');
  const [batchArrival, setBatchArrival] = useState('2026-12-29T20:00');
  const [batchDeparture, setBatchDeparture] = useState('2026-12-30T08:00');

  const fleetBookings = useMemo(
    () => bookings.filter((b) => b.isFleetBooking || b.customerId === 'user-fleet'),
    [bookings]
  );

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

  const toggleVehicleSelect = (id: string) => {
    setSelectedVehicleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBatchBook = () => {
    const hub = listings.find((l) => l.id === targetHubId);
    if (!hub || selectedVehicleIds.length === 0) {
      showToast('Select at least one vehicle and a target hub', 'info');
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
      customerName: currentUser?.company || currentUser?.name || 'Commercial Fleet Operator',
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
      paymentMode: 'Demo Corporate Fleet Wallet',
      paymentStatus: 'demo-paid',
      isFleetBooking: true,
    });
    setSelectedVehicleIds([]);
  };

  const totalSpend = fleetBookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((s, b) => s + b.totalAmount, 0);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <p className="text-xs font-medium text-[#22E58B]">Commercial Fleet Workspace</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
          Fleet Vehicles &amp; Multi-Bay Reservations
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Register trucks, buses, and vans, reserve adjacent overnight bays in batch, and monitor parking spend.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
          <div className="text-xs text-slate-400">Registered Vehicles</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white mt-1">{fleetVehicles.length}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
          <div className="text-xs text-slate-400">Heavy Trucks &amp; Buses</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#22E58B] mt-1">
            {fleetVehicles.filter((v) => v.type === 'truck' || v.type === 'bus').length}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
          <div className="text-xs text-slate-400">Fleet Reservations</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white mt-1">{fleetBookings.length}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
          <div className="text-xs text-slate-400">Tracked Spend (Demo)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#22E58B] mt-1">
            {formatCurrency(totalSpend)}
          </div>
        </div>
      </div>

      {/* Batch booking + expense chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-4">
          <h2 className="text-base font-semibold text-white">Multi-Vehicle Batch Bay Booking</h2>
          <p className="text-xs text-slate-400">
            Check vehicles in the table below, pick a destination hub, and confirm adjacent bays together.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs text-slate-400">Destination parking hub</label>
              <select
                value={targetHubId}
                onChange={(e) => setTargetHubId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              >
                {listings
                  .filter((l) => l.approvalStatus === 'approved')
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.availableSpaces} open)
                    </option>
                  ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-400">Arrival</label>
              <input
                type="datetime-local"
                value={batchArrival}
                onChange={(e) => setBatchArrival(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-400">Departure</label>
              <input
                type="datetime-local"
                value={batchDeparture}
                onChange={(e) => setBatchDeparture(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
              />
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-mono text-slate-300">
              {selectedVehicleIds.length} vehicle(s) selected
            </span>
            <button
              type="button"
              onClick={handleBatchBook}
              className="px-4 py-2 rounded-xl bg-[#22E58B] text-[#05130C] text-xs font-bold hover:bg-[#18C978]"
            >
              Book Selected Bays
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3">
          <h2 className="text-base font-semibold text-white">Monthly Fleet Parking Spend (Sample)</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={FLEET_EXPENSE_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ background: '#09101F', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10 }}
                  formatter={(v) => [formatCurrency(Number(v ?? 0)), 'Spend']}
                />
                <Bar dataKey="spend" fill="#22E58B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Add vehicle form */}
      <form onSubmit={handleAddVehicle} className="rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-4">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <Truck className="w-4 h-4 text-[#22E58B]" /> Register New Fleet Vehicle
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input
            value={regNo}
            onChange={(e) => setRegNo(e.target.value)}
            placeholder="Reg No (TS-09-AB-1234)"
            className="h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white font-mono uppercase"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as VehicleType)}
            className="h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
          >
            <option value="truck">Heavy Truck</option>
            <option value="bus">Bus / Coach</option>
            <option value="commercial">Commercial Van</option>
            <option value="car">Car</option>
          </select>
          <input
            value={makeModel}
            onChange={(e) => setMakeModel(e.target.value)}
            placeholder="Make & Model"
            className="h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
          />
          <input
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            placeholder="25 Tons / 45 Seats"
            className="h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
          />
          <input
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
            placeholder="Driver Name"
            className="h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
          />
          <div className="flex gap-2">
            <input
              value={driverPhone}
              onChange={(e) => setDriverPhone(e.target.value)}
              placeholder="Phone"
              className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
            />
            <button
              type="submit"
              className="h-10 px-3 rounded-lg bg-[#22E58B] text-[#05130C] text-xs font-semibold hover:bg-[#18C978] shrink-0"
              title="Add vehicle"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>

      {/* Fleet Table */}
      <div className="rounded-2xl border border-white/10 bg-[#0F172A] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10">
          <h2 className="text-base font-semibold text-white">Registered Fleet Roster</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[700px]">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="py-3 px-4 font-medium w-10">Pick</th>
                <th className="py-3 px-4 font-medium">Registration</th>
                <th className="py-3 px-4 font-medium">Type &amp; Model</th>
                <th className="py-3 px-4 font-medium">Driver</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {fleetVehicles.map((v) => (
                <tr key={v.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-4">
                    <input
                      type="checkbox"
                      checked={selectedVehicleIds.includes(v.id)}
                      onChange={() => toggleVehicleSelect(v.id)}
                      className="accent-[#22E58B]"
                    />
                  </td>
                  <td className="py-3.5 px-4 font-mono text-white font-semibold">{v.registrationNumber}</td>
                  <td className="py-3.5 px-4 text-slate-200">
                    {VEHICLE_TYPE_META[v.type].shortLabel} · {v.makeModel}
                    <div className="text-slate-500">{v.capacityTonsOrSeats}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">
                    {v.driverName}
                    <div className="text-slate-500 font-mono">{v.driverPhone}</div>
                  </td>
                  <td className="py-3.5 px-4 capitalize text-slate-300">{v.status}</td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => deleteFleetVehicle(v.id)}
                      className="text-rose-400 hover:text-rose-300 inline-flex items-center gap-1"
                    >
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

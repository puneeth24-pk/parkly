import { ArrowLeft, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParkly } from '../../context/ParklyContext';
import { generateSlotsForListing, VEHICLE_TYPE_META } from '../../data/seedData';
import { formatCurrency } from '../../services/googleMaps';
import type { Booking, VehicleType } from '../../types';

export function BookingPage() {
  const {
    listings,
    selectedParkingId,
    searchPrefill,
    currentUser,
    platformSettings,
    createBooking,
    navigate,
    showToast,
  } = useParkly();

  const listing = listings.find((l) => l.id === selectedParkingId) ?? listings[0];
  const initialVehicle: VehicleType =
    listing && listing.vehicleTypes.includes(searchPrefill.vehicleType as VehicleType)
      ? (searchPrefill.vehicleType as VehicleType)
      : listing?.vehicleTypes[0] ?? 'car';

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [vehicleType, setVehicleType] = useState<VehicleType>(initialVehicle);
  const [arrivalTime, setArrivalTime] = useState(searchPrefill.arrival || '2026-12-28T10:00');
  const [departureTime, setDepartureTime] = useState(searchPrefill.departure || '2026-12-28T18:00');
  const [vehicleNumber, setVehicleNumber] = useState(
    currentUser?.savedVehicles?.[0]?.split(' ')[0] ?? 'KA-01-MJ-4821'
  );
  const [customerName, setCustomerName] = useState(currentUser?.name ?? 'Karthik Reddy');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone ?? '+91 98450 22190');
  const [selectedSlotLabels, setSelectedSlotLabels] = useState<string[]>([]);
  const [paymentMode, setPaymentMode] = useState('Demo UPI');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const slots = useMemo(
    () => (listing ? generateSlotsForListing(listing, vehicleType) : []),
    [listing, vehicleType]
  );

  const durationHours = useMemo(() => {
    const start = new Date(arrivalTime).getTime();
    const end = new Date(departureTime).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 1;
    return Math.max(1, Math.ceil((end - start) / 3600000));
  }, [arrivalTime, departureTime]);

  const pricingBreakdown = useMemo(() => {
    if (!listing) return { unitRate: 0, subtotal: 0, serviceFee: 0, gst: 0, total: 0 };
    const qty = Math.max(1, selectedSlotLabels.length);
    const isCommercial = vehicleType === 'truck' || vehicleType === 'commercial' || vehicleType === 'bus';
    const rawPerVehicle =
      durationHours >= 24
        ? Math.ceil(durationHours / 24) * listing.pricing.daily
        : durationHours >= 10
        ? listing.pricing.overnight
        : durationHours * listing.pricing.hourly;
    const unitRate = rawPerVehicle + (isCommercial ? listing.pricing.commercialSurcharge : 0);
    const subtotal = unitRate * qty;
    const serviceFee = Math.round(subtotal * (platformSettings.serviceFeePercent / 100));
    const gst = Math.round((subtotal + serviceFee) * (platformSettings.gstPercent / 100));
    return { unitRate, subtotal, serviceFee, gst, total: subtotal + serviceFee + gst };
  }, [listing, selectedSlotLabels.length, vehicleType, durationHours, platformSettings]);

  if (!listing) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-slate-700">
        No parking space selected.
      </div>
    );
  }

  const toggleSlot = (label: string, status: string) => {
    if (status !== 'available') return;
    setSelectedSlotLabels((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleConfirm = () => {
    if (!vehicleNumber.trim() || !customerName.trim() || !customerPhone.trim()) {
      setFormError('Please enter your name, phone number, and vehicle number.');
      return;
    }
    const created = createBooking({
      parkingId: listing.id,
      parkingName: listing.name,
      parkingCity: listing.city,
      parkingHighway: listing.highway,
      ownerId: listing.ownerId,
      customerId: currentUser?.id ?? 'guest-customer',
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      vehicleType,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      slotLabels: selectedSlotLabels,
      quantity: selectedSlotLabels.length,
      arrivalTime,
      departureTime,
      durationHours,
      pricePerUnit: pricingBreakdown.unitRate,
      subtotal: pricingBreakdown.subtotal,
      serviceFee: pricingBreakdown.serviceFee,
      gst: pricingBreakdown.gst,
      totalAmount: pricingBreakdown.total,
      status: 'confirmed',
      paymentMode,
      paymentStatus: 'demo-paid',
      isFleetBooking: currentUser?.role === 'fleet' || selectedSlotLabels.length > 2,
    });
    setConfirmedBooking(created);
    setStep(4);
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate('parking-details', { parkingId: listing.id })}
        className="text-sm font-medium text-slate-500 hover:text-blue-600 inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to {listing.name}
      </button>

      <div>
        <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Slot Booking</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
          Reserve your parking slot
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {listing.name} · {listing.city} ({listing.highway})
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { n: 1, label: '1. Vehicle & Time' },
          { n: 2, label: '2. Pick Slot(s)' },
          { n: 3, label: '3. Demo Checkout' },
          { n: 4, label: '4. Confirmed' },
        ].map((s) => (
          <div
            key={s.n}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap border ${
              step === s.n
                ? 'bg-blue-600 text-white border-blue-600'
                : step > s.n
                ? 'bg-purple-50 text-purple-700 border-purple-200'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            {s.label}
          </div>
        ))}
      </div>

      {formError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {formError}
        </div>
      )}

      {step === 1 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Vehicle type</label>
              <select
                value={vehicleType}
                onChange={(e) => {
                  setVehicleType(e.target.value as VehicleType);
                  setSelectedSlotLabels([]);
                }}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
              >
                {listing.vehicleTypes.map((vt) => (
                  <option key={vt} value={vt}>
                    {VEHICLE_TYPE_META[vt].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Vehicle number</label>
              <input
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="KA-01-MJ-4821"
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono uppercase text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Arrival</label>
              <input
                type="datetime-local"
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Departure</label>
              <input
                type="datetime-local"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <span className="text-sm text-slate-600">
              Duration: <strong className="text-slate-900">{durationHours} hour(s)</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                if (new Date(departureTime) <= new Date(arrivalTime)) {
                  setFormError('Departure time must be after arrival time.');
                  return;
                }
                setFormError(null);
                setStep(2);
              }}
              className="px-6 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              Choose Slots
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Choose {VEHICLE_TYPE_META[vehicleType].shortLabel} slot(s)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tap any available slot below to reserve it.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-blue-50 border border-blue-400" /> Open
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-gradient-to-r from-blue-600 to-purple-600" /> Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-200" /> Taken
              </span>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
            {slots.map((slot) => {
              const isSelected = selectedSlotLabels.includes(slot.label);
              const disabled = slot.status !== 'available';
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleSlot(slot.label, slot.status)}
                  className={`h-16 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-0.5 transition-all ${
                    isSelected
                      ? 'bg-gradient-to-br from-blue-600 to-purple-600 text-white border-transparent shadow-md'
                      : disabled
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-blue-50/50 text-blue-900 border-blue-200 hover:border-blue-500 hover:bg-blue-50'
                  }`}
                >
                  <span className="font-mono">{slot.label}</span>
                  <span className={`text-[10px] font-medium ${isSelected ? 'text-white/85' : disabled ? 'text-slate-400' : 'text-purple-700'}`}>
                    {slot.evReady ? 'EV Ready' : slot.status === 'available' ? (slot.covered ? 'Covered' : 'Open') : 'Taken'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2.5 rounded-full border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back
            </button>
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-slate-600">
                Selected: <span className="text-purple-700">{selectedSlotLabels.join(', ') || 'None'}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  if (selectedSlotLabels.length === 0) {
                    setFormError('Please select at least one open slot.');
                    showToast('Select at least one open slot', 'info');
                    return;
                  }
                  setFormError(null);
                  setStep(3);
                }}
                className="px-6 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                Continue to Checkout
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Driver &amp; checkout details</h2>
            <div className="rounded-xl border border-pink-200 bg-pink-50 px-4 py-3 text-xs text-pink-800">
              Investor demo mode: no real card is charged. Confirmation updates slot availability live.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Full name</label>
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Phone number</label>
                <input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">Demo payment method</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {['Demo UPI', 'Demo Card', 'Demo Fleet Wallet'].map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMode(pm)}
                    className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
                      paymentMode === pm
                        ? 'border-purple-500 bg-purple-50 text-purple-700'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 shrink-0" />
                    {pm}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{listing.cancellationPolicy}</span>
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-full border border-slate-200 text-sm font-medium text-slate-700"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-bold hover:from-blue-700 hover:to-purple-700 shadow-sm"
              >
                Confirm Booking · {formatCurrency(pricingBreakdown.total)}
              </button>
            </div>
          </div>

          <aside className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4 h-fit">
            <h3 className="text-base font-bold text-slate-900">Price summary</h3>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Location</span>
                <span className="font-semibold text-slate-900 text-right max-w-[60%]">{listing.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Vehicle</span>
                <span className="font-mono font-semibold text-slate-900">{vehicleNumber.toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span>Slot(s)</span>
                <span className="font-mono font-bold text-purple-700">{selectedSlotLabels.join(', ')}</span>
              </div>
              <div className="flex justify-between">
                <span>Duration</span>
                <span className="tabular-nums">{durationHours} hr(s)</span>
              </div>
            </div>
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs tabular-nums text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal ({selectedSlotLabels.length} × {formatCurrency(pricingBreakdown.unitRate)})</span>
                <span className="font-semibold text-slate-900">{formatCurrency(pricingBreakdown.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Service fee ({platformSettings.serviceFeePercent}%)</span>
                <span>{formatCurrency(pricingBreakdown.serviceFee)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST ({platformSettings.gstPercent}%)</span>
                <span>{formatCurrency(pricingBreakdown.gst)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-3 border-t border-slate-100">
                <span>Total (Demo)</span>
                <span className="text-blue-700">{formatCurrency(pricingBreakdown.total)}</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {step === 4 && confirmedBooking && (
        <div className="rounded-3xl bg-white border border-blue-200 p-8 max-w-xl mx-auto text-center shadow-lg space-y-5">
          <CheckCircle2 className="w-14 h-14 text-blue-600 mx-auto" />
          <div>
            <p className="text-xs font-semibold text-purple-700 uppercase tracking-wider">
              Booking confirmed
            </p>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-1">
              {confirmedBooking.id}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Show this booking ID at the gate on arrival.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Parking place</span>
              <span className="font-semibold text-slate-900">{confirmedBooking.parkingName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Slot(s)</span>
              <span className="font-mono font-bold text-purple-700">{confirmedBooking.slotLabels.join(', ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Vehicle</span>
              <span className="font-mono font-semibold text-slate-900">{confirmedBooking.vehicleNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Arrival</span>
              <span className="text-slate-800">{confirmedBooking.arrivalTime.replace('T', ' ')}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-sm">
              <span className="text-slate-700">Total paid (demo)</span>
              <span className="text-blue-700">{formatCurrency(confirmedBooking.totalAmount)}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('customer-dashboard')}
              className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              View My Bookings
            </button>
            <button
              type="button"
              onClick={() => navigate('cities')}
              className="px-5 py-2.5 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Cities
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

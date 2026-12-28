import { ArrowLeft, CheckCircle2, CreditCard, ShieldCheck, Zap } from 'lucide-react';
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
  const [paymentMode, setPaymentMode] = useState('Demo UPI Checkout');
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
    return {
      unitRate,
      subtotal,
      serviceFee,
      gst,
      total: subtotal + serviceFee + gst,
    };
  }, [listing, selectedSlotLabels.length, vehicleType, durationHours, platformSettings]);

  if (!listing) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-white">No parking space selected.</p>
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
      setFormError('Please enter your name, phone number, and vehicle registration number.');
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
        className="text-sm text-slate-400 hover:text-[#22E58B] inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to {listing.name}
      </button>

      <div>
        <p className="text-xs font-medium text-[#22E58B]">Reservation Workflow</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
          Reserve Parking Bay
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          {listing.name} · {listing.city} ({listing.highway})
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { n: 1, label: '1. Vehicle & Schedule' },
          { n: 2, label: '2. Choose Bay(s)' },
          { n: 3, label: '3. Demo Checkout' },
          { n: 4, label: '4. Confirmation' },
        ].map((s) => (
          <div
            key={s.n}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap border ${
              step === s.n
                ? 'bg-[#22E58B] text-[#05130C] border-[#22E58B] font-semibold'
                : step > s.n
                ? 'bg-[#22E58B]/15 text-[#22E58B] border-[#22E58B]/30'
                : 'bg-[#0F172A] text-slate-400 border-white/10'
            }`}
          >
            {s.label}
          </div>
        ))}
      </div>

      {formError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {formError}
        </div>
      )}

      {/* Step 1 */}
      {step === 1 && (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Vehicle category</label>
              <select
                value={vehicleType}
                onChange={(e) => {
                  setVehicleType(e.target.value as VehicleType);
                  setSelectedSlotLabels([]);
                }}
                className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
              >
                {listing.vehicleTypes.map((vt) => (
                  <option key={vt} value={vt}>
                    {VEHICLE_TYPE_META[vt].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Vehicle registration number</label>
              <input
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="e.g. KA-01-MJ-4821"
                className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white font-mono uppercase"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Arrival date &amp; time</label>
              <input
                type="datetime-local"
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Departure date &amp; time</label>
              <input
                type="datetime-local"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <span className="text-sm text-slate-300 font-mono tabular-nums">
              Duration: <strong className="text-white">{durationHours} hour(s)</strong>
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
              className="px-5 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978]"
            >
              Continue to Slot Selection
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Visual Slot Picker */}
      {step === 2 && (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">
                Select {VEHICLE_TYPE_META[vehicleType].shortLabel} Bay(s)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Click one or more green bays to reserve adjacent parking spots.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#22E58B]/20 border border-[#22E58B]" /> Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#22E58B]" /> Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-700" /> Occupied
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
                  className={`h-16 rounded-xl border text-xs font-mono font-semibold flex flex-col items-center justify-center gap-1 transition-all ${
                    isSelected
                      ? 'bg-[#22E58B] text-[#05130C] border-[#22E58B]'
                      : disabled
                      ? 'bg-slate-800/70 text-slate-500 border-white/5 cursor-not-allowed'
                      : 'bg-[#070B14] text-white border-[#22E58B]/40 hover:border-[#22E58B] hover:bg-[#22E58B]/10'
                  }`}
                >
                  <span>{slot.label}</span>
                  {slot.evReady && (
                    <span className={`inline-flex items-center gap-0.5 text-[10px] ${isSelected ? 'text-[#05130C]' : 'text-[#22E58B]'}`}>
                      <Zap className="w-2.5 h-2.5" /> EV
                    </span>
                  )}
                  {!slot.evReady && (
                    <span className={`text-[10px] font-sans ${isSelected ? 'text-[#05130C]/80' : 'text-slate-400'}`}>
                      {slot.status === 'available' ? (slot.covered ? 'Covered' : 'Open') : slot.status}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2.5 rounded-xl border border-white/15 text-sm text-slate-200 hover:bg-white/5"
            >
              Back
            </button>
            <div className="flex items-center gap-4">
              <span className="text-xs font-mono tabular-nums text-slate-300">
                {selectedSlotLabels.length} bay(s): {selectedSlotLabels.join(', ') || 'None'}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (selectedSlotLabels.length === 0) {
                    setFormError('Please select at least one available parking bay.');
                    showToast('Select at least one available bay', 'info');
                    return;
                  }
                  setFormError(null);
                  setStep(3);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978]"
              >
                Review &amp; Checkout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Breakdown & Simulated Demo Checkout */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0F172A] p-6 space-y-5">
            <h2 className="text-lg font-bold text-white">Driver &amp; Payment Details (Demo Mode)</h2>
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3.5 text-xs text-amber-200 leading-relaxed">
              Simulated demo checkout: no real payment card is charged and no live transaction is
              processed.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Full name</label>
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Contact phone</label>
                <input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-slate-400">Simulated payment method</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {['Demo UPI Checkout', 'Demo Card Checkout', 'Demo Fleet Wallet'].map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMode(pm)}
                    className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors ${
                      paymentMode === pm
                        ? 'border-[#22E58B] bg-[#22E58B]/10 text-[#22E58B]'
                        : 'border-white/10 bg-[#070B14] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 shrink-0" />
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-[#22E58B] shrink-0" />
              <span>{listing.cancellationPolicy}</span>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-xl border border-white/15 text-sm text-slate-200 hover:bg-white/5"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="px-6 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-bold hover:bg-[#18C978]"
              >
                Confirm Reservation · {formatCurrency(pricingBreakdown.total)}
              </button>
            </div>
          </div>

          <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0B1120] p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-white">Price Breakdown</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Facility</span>
                <span className="text-right font-medium text-white max-w-[60%]">{listing.name}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Vehicle</span>
                <span className="font-mono text-white">{vehicleNumber.toUpperCase()}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Selected Bays</span>
                <span className="font-mono text-[#22E58B]">{selectedSlotLabels.join(', ')}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Duration</span>
                <span className="font-mono tabular-nums">{durationHours} hr(s)</span>
              </div>
            </div>
            <div className="pt-3 border-t border-white/10 space-y-2 text-xs font-mono tabular-nums">
              <div className="flex justify-between text-slate-300">
                <span className="font-sans">Bay Subtotal ({selectedSlotLabels.length} × {formatCurrency(pricingBreakdown.unitRate)})</span>
                <span>{formatCurrency(pricingBreakdown.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="font-sans">Platform Service Fee ({platformSettings.serviceFeePercent}%)</span>
                <span>{formatCurrency(pricingBreakdown.serviceFee)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="font-sans">GST ({platformSettings.gstPercent}%)</span>
                <span>{formatCurrency(pricingBreakdown.gst)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-white pt-3 border-t border-white/10">
                <span className="font-sans">Total (Demo)</span>
                <span className="text-[#22E58B]">{formatCurrency(pricingBreakdown.total)}</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Step 4: Receipt */}
      {step === 4 && confirmedBooking && (
        <div className="rounded-2xl border border-[#22E58B]/40 bg-[#0F172A] p-8 max-w-2xl mx-auto text-center space-y-5">
          <CheckCircle2 className="w-14 h-14 text-[#22E58B] mx-auto" />
          <div>
            <p className="text-xs font-medium text-[#22E58B]">Reservation Confirmed (Demo Checkout)</p>
            <h2 className="text-2xl font-bold text-white mt-1">Booking ID: {confirmedBooking.id}</h2>
            <p className="text-sm text-slate-400 mt-1">
              Show this booking reference at the ANPR gate upon arrival.
            </p>
          </div>
          <div className="rounded-xl bg-[#070B14] border border-white/10 p-4 text-left text-xs space-y-2 font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-400 font-sans">Parking Hub</span>
              <span className="text-white font-sans font-medium">{confirmedBooking.parkingName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-sans">Bay(s)</span>
              <span className="text-[#22E58B]">{confirmedBooking.slotLabels.join(', ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-sans">Vehicle</span>
              <span className="text-white">{confirmedBooking.vehicleNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-sans">Arrival</span>
              <span className="text-white">{confirmedBooking.arrivalTime.replace('T', ' ')}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/10 font-bold">
              <span className="text-slate-300 font-sans">Total (Demo Paid)</span>
              <span className="text-[#22E58B]">{formatCurrency(confirmedBooking.totalAmount)}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(currentUser?.role === 'fleet' ? 'fleet-dashboard' : 'customer-dashboard')}
              className="px-5 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978]"
            >
              View Booking History
            </button>
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="px-5 py-2.5 rounded-xl border border-white/15 text-sm text-white hover:bg-white/5"
            >
              Book Another Stop
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

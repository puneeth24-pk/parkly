import { ArrowLeft, ArrowRight, CheckCircle2, Upload } from 'lucide-react';
import { ChangeEvent, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { useParkly } from '../../context/ParklyContext';
import { PARKLY_IMAGES } from '../../data/seedData';
import { CITY_CENTERS, formatCurrency } from '../../services/googleMaps';
import type { FacilityFlags, VehicleType } from '../../types';

const STEP_LABELS = [
  '1. Location',
  '2. Details',
  '3. Facilities',
  '4. Pricing',
  '5. Availability',
  '6. Photos',
  '7. Preview',
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const PRESET_GALLERY = [
  PARKLY_IMAGES.truckHubBengaluru,
  PARKLY_IMAGES.evPlazaHyderabad,
  PARKLY_IMAGES.busDepotTirupati,
  PARKLY_IMAGES.highwayRestChennai,
  PARKLY_IMAGES.secureCarPark,
];

export function ListYourSpacePage() {
  const { currentUser, addListing, navigate } = useParkly();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Location
  const [name, setName] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [address, setAddress] = useState('');
  const [highway, setHighway] = useState('NH-44');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(CITY_CENTERS.Bengaluru);

  // Step 2: Parking details
  const [dimensions, setDimensions] = useState('120m × 60m (Paved)');
  const [capacityByType, setCapacityByType] = useState<Record<VehicleType, number>>({
    truck: 15,
    bus: 6,
    car: 25,
    bike: 20,
    commercial: 8,
  });

  // Step 3: Facilities
  const [facilities, setFacilities] = useState<FacilityFlags>({
    cctv: true,
    security: true,
    lighting: true,
    restrooms: true,
    restaurants: false,
    water: true,
    evCharging: false,
    emergencyAssistance: false,
  });

  // Step 4: Pricing
  const [hourly, setHourly] = useState(70);
  const [daily, setDaily] = useState(380);
  const [overnight, setOvernight] = useState(290);
  const [commercialSurcharge, setCommercialSurcharge] = useState(40);

  // Step 5: Availability
  const [operatingDays, setOperatingDays] = useState<string[]>(DAYS);
  const [operatingHours, setOperatingHours] = useState('24 Hours');
  const [availableSpaces, setAvailableSpaces] = useState(74);
  const [temporaryUnavailable, setTemporaryUnavailable] = useState(false);

  // Step 6: Images & description
  const [description, setDescription] = useState(
    'Secure, well-lit highway parking yard with direct access lane, boom barrier entry, and easy turning radius for heavy vehicles.'
  );
  const [selectedImages, setSelectedImages] = useState<string[]>([PARKLY_IMAGES.truckHubBengaluru]);

  const totalCapacity = Object.values(capacityByType).reduce((sum, n) => sum + Number(n || 0), 0);
  const supportedTypes = (Object.keys(capacityByType) as VehicleType[]).filter(
    (k) => capacityByType[k] > 0
  );

  const toggleDay = (day: string) => {
    setOperatingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedImages((prev) => [reader.result as string, ...prev].slice(0, 4));
      }
    };
    reader.readAsDataURL(file);
  };

  const validateStep = (s: number): string | null => {
    if (s === 1) {
      if (!name.trim()) return 'Enter a parking location name.';
      if (!address.trim()) return 'Enter the street/service-road address.';
      if (!highway.trim()) return 'Enter the nearby highway name or number.';
    }
    if (s === 2 && totalCapacity <= 0) {
      return 'Add capacity for at least one vehicle category.';
    }
    if (s === 4 && (hourly <= 0 || daily <= 0)) {
      return 'Hourly and daily prices must be greater than zero.';
    }
    if (s === 5 && operatingDays.length === 0) {
      return 'Select at least one operating day.';
    }
    return null;
  };

  const goNext = () => {
    const msg = validateStep(step);
    if (msg) {
      setError(msg);
      return;
    }
    setError(null);
    if (step === 2) {
      setAvailableSpaces(totalCapacity);
    }
    setStep((prev) => Math.min(7, prev + 1));
  };

  const handlePublish = () => {
    const created = addListing({
      name: name.trim(),
      city,
      highway: highway.trim(),
      address: address.trim(),
      coordinates: coords,
      ownerId: currentUser?.id ?? 'user-owner',
      ownerName: currentUser?.name ?? 'Independent Owner',
      contactPhone: currentUser?.phone ?? '+91 98801 55412',
      contactEmail: currentUser?.email ?? 'owner@parkly.demo',
      description: description.trim(),
      dimensions: dimensions.trim(),
      vehicleTypes: supportedTypes,
      capacityByType,
      totalCapacity,
      availableSpaces: Math.min(totalCapacity, Math.max(0, availableSpaces)),
      pricing: { hourly, daily, overnight, commercialSurcharge },
      operatingDays,
      operatingHours,
      temporaryUnavailable,
      facilities,
      images: selectedImages.length > 0 ? selectedImages : [PARKLY_IMAGES.truckHubBengaluru],
      cancellationPolicy: 'Free cancellation up to 2 hours before arrival.',
    });
    navigate('parking-details', { parkingId: created.id });
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <p className="text-xs font-medium text-[#22E58B]">Space Owner Onboarding</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
          List Your Parking Space
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Complete all 7 steps to publish your yard, lot, or driveway straight into PARKLY Explore.
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {STEP_LABELS.map((label, idx) => {
          const n = idx + 1;
          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (n < step) setStep(n);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                step === n
                  ? 'bg-[#22E58B] text-[#05130C] border-[#22E58B] font-semibold'
                  : step > n
                  ? 'bg-[#22E58B]/15 text-[#22E58B] border-[#22E58B]/30'
                  : 'bg-[#0F172A] text-slate-400 border-white/10'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-6 space-y-6">
        {/* Step 1: Location */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Step 1: Location &amp; Map Coordinates</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs text-slate-400">Parking space name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Hosur Road Highway Freight Bay"
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">City *</label>
                <select
                  value={city}
                  onChange={(e) => {
                    const c = e.target.value;
                    setCity(c);
                    if (CITY_CENTERS[c]) setCoords(CITY_CENTERS[c]);
                  }}
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
                >
                  <option value="Bengaluru">Bengaluru</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Tirupati">Tirupati</option>
                  <option value="Chennai">Chennai</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Nearby highway *</label>
                <input
                  value={highway}
                  onChange={(e) => setHighway(e.target.value)}
                  placeholder="NH-44, NH-48, ORR..."
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs text-slate-400">Full address / landmark *</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot 21, Service Lane near Toll Plaza..."
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Click map to position GPS pin</span>
                <span className="font-mono tabular-nums text-[#22E58B]">
                  {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                </span>
              </div>
              <ParklyMap
                listings={[]}
                pickedCoords={coords}
                onMapClickCoords={setCoords}
                heightClass="h-[280px]"
                showSearch={false}
              />
            </div>
          </div>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Step 2: Dimensions &amp; Capacity</h2>
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400">Space dimensions &amp; surface</label>
              <input
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {([
                ['truck', 'Heavy Trucks'],
                ['bus', 'Buses / Coaches'],
                ['car', 'Cars / SUVs'],
                ['bike', 'Motorcycles'],
                ['commercial', 'Commercial Vans'],
              ] as const).map(([key, label]) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-xs text-slate-400">{label}</label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={capacityByType[key]}
                    onChange={(e) =>
                      setCapacityByType((prev) => ({
                        ...prev,
                        [key]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>
            <p className="text-sm text-[#22E58B] font-mono tabular-nums">
              Total parking capacity: {totalCapacity} bays
            </p>
          </div>
        )}

        {/* Step 3: Facilities */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Step 3: Facilities &amp; Safety</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([
                ['cctv', 'CCTV Surveillance'],
                ['security', 'Security Personnel'],
                ['lighting', 'High-Mast Lighting'],
                ['restrooms', 'Restrooms / Showers'],
                ['restaurants', 'Restaurant / Food Court'],
                ['water', 'Drinking Water'],
                ['evCharging', 'EV Charging Stations'],
                ['emergencyAssistance', 'Emergency Assistance'],
              ] as const).map(([key, label]) => (
                <label
                  key={key}
                  className={`flex items-center justify-between px-4 py-3.5 rounded-xl border cursor-pointer transition-colors ${
                    facilities[key]
                      ? 'border-[#22E58B]/60 bg-[#22E58B]/10 text-white'
                      : 'border-white/10 bg-[#070B14] text-slate-400'
                  }`}
                >
                  <span className="text-sm font-medium">{label}</span>
                  <input
                    type="checkbox"
                    checked={facilities[key]}
                    onChange={(e) =>
                      setFacilities((prev) => ({ ...prev, [key]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#22E58B]"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Pricing */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Step 4: Pricing Structure (INR)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Hourly price (₹)</label>
                <input
                  type="number"
                  min={10}
                  value={hourly}
                  onChange={(e) => setHourly(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Daily price — 24h (₹)</label>
                <input
                  type="number"
                  min={50}
                  value={daily}
                  onChange={(e) => setDaily(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Overnight parking price (₹)</label>
                <input
                  type="number"
                  min={50}
                  value={overnight}
                  onChange={(e) => setOvernight(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Commercial vehicle surcharge (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={commercialSurcharge}
                  onChange={(e) => setCommercialSurcharge(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white font-mono tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Availability */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Step 5: Operating Schedule &amp; Availability</h2>
            <div className="space-y-2">
              <label className="text-xs text-slate-400">Operating days</label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const active = operatingDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#22E58B] text-[#05130C] border-[#22E58B] font-semibold'
                          : 'bg-[#070B14] text-slate-400 border-white/15'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Opening hours</label>
                <input
                  value={operatingHours}
                  onChange={(e) => setOperatingHours(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Currently available slots</label>
                <input
                  type="number"
                  min={0}
                  max={totalCapacity}
                  value={availableSpaces}
                  onChange={(e) => setAvailableSpaces(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white font-mono tabular-nums"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={temporaryUnavailable}
                onChange={(e) => setTemporaryUnavailable(e.target.checked)}
                className="accent-[#22E58B]"
              />
              Mark as temporarily unavailable after publishing
            </label>
          </div>
        )}

        {/* Step 6: Photos */}
        {step === 6 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Step 6: Photos &amp; Description</h2>
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400">Upload a parking-space photo</label>
              <label className="flex items-center justify-center gap-2 h-24 rounded-xl border border-dashed border-white/20 bg-[#070B14] text-xs text-slate-300 hover:border-[#22E58B] cursor-pointer">
                <Upload className="w-4 h-4 text-[#22E58B]" />
                Choose local image (JPG / PNG)
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-slate-400">Or select sample facility photography</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {PRESET_GALLERY.map((img) => {
                  const chosen = selectedImages.includes(img);
                  return (
                    <button
                      key={img}
                      type="button"
                      onClick={() =>
                        setSelectedImages((prev) =>
                          prev.includes(img) ? prev.filter((x) => x !== img) : [...prev, img].slice(0, 4)
                        )
                      }
                      className={`h-20 rounded-lg overflow-hidden border-2 ${
                        chosen ? 'border-[#22E58B]' : 'border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="Facility preview" className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400">Facility description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
              />
            </div>
          </div>
        )}

        {/* Step 7: Preview & Publish */}
        {step === 7 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-white">Step 7: Preview &amp; Publish Listing</h2>
            <div className="rounded-xl border border-white/10 bg-[#070B14] overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-5 h-52 md:h-auto">
                <img
                  src={selectedImages[0] ?? PARKLY_IMAGES.truckHubBengaluru}
                  alt={name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="md:col-span-7 p-5 space-y-3">
                <div>
                  <p className="text-xs text-[#22E58B] font-medium">
                    {city} · {highway}
                  </p>
                  <h3 className="text-xl font-bold text-white">{name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{address}</p>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{description}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-white pt-2 border-t border-white/10">
                  <span>{totalCapacity} total bays</span>
                  <span className="text-[#22E58B]">{formatCurrency(hourly)} / hr</span>
                  <span>{formatCurrency(daily)} / day</span>
                  <span>{operatingHours}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wizard footer nav */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="px-4 py-2.5 rounded-xl border border-white/15 text-sm text-slate-200 hover:bg-white/5 disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Previous
          </button>

          {step < 7 ? (
            <button
              type="button"
              onClick={goNext}
              className="px-5 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978] inline-flex items-center gap-1.5"
            >
              Next Step <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePublish}
              className="px-6 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-bold hover:bg-[#18C978] inline-flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" /> Publish Listing Live
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { CheckCircle2, Upload } from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { useParkly } from '../../context/ParklyContext';
import { PARKLY_IMAGES } from '../../data/seedData';
import { CITY_CENTERS, formatCurrency } from '../../services/googleMaps';
import type { FacilityFlags, VehicleType } from '../../types';

const PRESET_GALLERY = [
  PARKLY_IMAGES.truckHubBengaluru,
  PARKLY_IMAGES.evPlazaHyderabad,
  PARKLY_IMAGES.busDepotTirupati,
  PARKLY_IMAGES.highwayRestChennai,
  PARKLY_IMAGES.secureCarPark,
];

export function ListYourSpacePage() {
  const { currentUser, addListing, navigate } = useParkly();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [highway, setHighway] = useState('NH-44');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(CITY_CENTERS.Bengaluru);
  const [description, setDescription] = useState(
    'Safe, well-lit parking space with clear entry/exit lanes and clean amenities nearby.'
  );
  const [dimensions, setDimensions] = useState('80m × 40m (Paved)');
  const [operatingHours, setOperatingHours] = useState('24 Hours');

  const [capacityByType, setCapacityByType] = useState<Record<VehicleType, number>>({
    car: 20,
    bike: 15,
    truck: 6,
    bus: 4,
    commercial: 4,
  });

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

  const [hourly, setHourly] = useState(60);
  const [daily, setDaily] = useState(320);
  const [overnight, setOvernight] = useState(240);
  const [commercialSurcharge, setCommercialSurcharge] = useState(40);
  const [selectedImage, setSelectedImage] = useState(PARKLY_IMAGES.secureCarPark);

  const totalCapacity = Object.values(capacityByType).reduce((sum, n) => sum + Number(n || 0), 0);
  const supportedTypes = (Object.keys(capacityByType) as VehicleType[]).filter(
    (k) => capacityByType[k] > 0
  );

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) {
      setError('Please enter your parking space name and full address.');
      return;
    }
    if (totalCapacity <= 0) {
      setError('Add at least 1 slot for any vehicle type.');
      return;
    }
    setError(null);
    const created = addListing({
      name: name.trim(),
      city,
      highway: highway.trim() || 'City Road',
      address: address.trim(),
      coordinates: coords,
      ownerId: currentUser?.id ?? 'user-owner',
      ownerName: currentUser?.name ?? 'Partner Owner',
      contactPhone: currentUser?.phone ?? '+91 98801 55412',
      contactEmail: currentUser?.email ?? 'owner@parkly.demo',
      description: description.trim(),
      dimensions: dimensions.trim(),
      vehicleTypes: supportedTypes,
      capacityByType,
      totalCapacity,
      availableSpaces: totalCapacity,
      pricing: { hourly, daily, overnight, commercialSurcharge },
      operatingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      operatingHours: operatingHours.trim() || '24 Hours',
      temporaryUnavailable: false,
      facilities,
      images: [selectedImage],
      cancellationPolicy: 'Free cancellation up to 2 hours before arrival.',
    });
    navigate('parking-details', { parkingId: created.id });
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-pink-600 uppercase tracking-wider">
            Owner Upload Form
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Upload your parking place
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Fill in the details below and click the map to pin your spot. Once published, drivers
            can find and book your slots immediately.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('owner-dashboard')}
          className="px-4 py-2 rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 self-start md:self-auto"
        >
          Go to Owner Portal
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handlePublish} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Clear single-page form */}
        <div className="lg:col-span-8 space-y-5">
          {/* 1. Place & Map */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">1. Location &amp; map pin</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-slate-700">Parking place name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Green Park Highway Lot"
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:bg-white focus:border-blue-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">City *</label>
                <select
                  value={city}
                  onChange={(e) => {
                    const c = e.target.value;
                    setCity(c);
                    if (CITY_CENTERS[c]) setCoords(CITY_CENTERS[c]);
                  }}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                >
                  <option value="Bengaluru">Bengaluru</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Tirupati">Tirupati</option>
                  <option value="Chennai">Chennai</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Area / Highway *</label>
                <input
                  value={highway}
                  onChange={(e) => setHighway(e.target.value)}
                  placeholder="e.g. NH-44, NH-48, MG Road"
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-slate-700">Full address / landmark *</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, exit number, toll plaza or nearby landmark..."
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Click map or drag the pink pin to place exact entrance</span>
                <span className="font-mono font-semibold text-purple-700">
                  {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                </span>
              </div>
              <ParklyMap
                listings={[]}
                pickedCoords={coords}
                onMapClickCoords={setCoords}
                focusCenter={{ lat: coords.lat, lng: coords.lng, zoom: 11 }}
                heightClass="h-[300px]"
                showLegend={false}
              />
            </div>
          </section>

          {/* 2. Slots & Vehicles */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">2. Available slots by vehicle</h2>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold tabular-nums">
                {totalCapacity} total slots
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {([
                ['car', 'Cars / SUVs'],
                ['bike', 'Bikes'],
                ['truck', 'Trucks'],
                ['bus', 'Buses'],
                ['commercial', 'Vans'],
              ] as const).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <label className="text-xs text-slate-600 font-medium">{label}</label>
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
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 font-semibold tabular-nums"
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Space size &amp; surface</label>
                <input
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Operating hours</label>
                <input
                  value={operatingHours}
                  onChange={(e) => setOperatingHours(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
              </div>
            </div>
          </section>

          {/* 3. Amenities */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              3. Mobility amenities available
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {([
                ['restrooms', 'Washrooms'],
                ['restaurants', 'Hotel / Food'],
                ['evCharging', 'EV Charging'],
                ['security', '24/7 Security'],
                ['cctv', 'CCTV Cameras'],
                ['lighting', 'Night Lighting'],
                ['water', 'Drinking Water'],
                ['emergencyAssistance', 'Emergency Help'],
              ] as const).map(([key, label]) => (
                <label
                  key={key}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    facilities[key]
                      ? 'border-purple-400 bg-purple-50 text-purple-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
                  }`}
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={facilities[key]}
                    onChange={(e) =>
                      setFacilities((prev) => ({ ...prev, [key]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-purple-600"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* 4. Pricing & Photo */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">4. Pricing &amp; photos</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Hourly (₹)</label>
                <input
                  type="number"
                  min={10}
                  value={hourly}
                  onChange={(e) => setHourly(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Daily 24h (₹)</label>
                <input
                  type="number"
                  min={50}
                  value={daily}
                  onChange={(e) => setDaily(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Overnight (₹)</label>
                <input
                  type="number"
                  min={50}
                  value={overnight}
                  onChange={(e) => setOvernight(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Truck extra (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={commercialSurcharge}
                  onChange={(e) => setCommercialSurcharge(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">Cover photo</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <label className="h-16 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/60 hover:bg-blue-50 flex flex-col items-center justify-center text-[10px] font-semibold text-blue-700 cursor-pointer">
                  <Upload className="w-4 h-4 mb-0.5" />
                  Upload
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
                {PRESET_GALLERY.map((img) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`h-16 rounded-xl overflow-hidden border-2 transition-all ${
                      selectedImage === img
                        ? 'border-pink-500 ring-2 ring-pink-200'
                        : 'border-slate-200 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Short description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
              />
            </div>
          </section>
        </div>

        {/* Right: Live Preview Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-md">
            <div className="px-4 py-2.5 bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 border-b border-slate-100 text-xs font-semibold text-purple-700">
              Live listing preview
            </div>
            <div className="h-40 bg-slate-100 overflow-hidden">
              <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
            </div>
            <div className="p-4 space-y-3">
              <div>
                <p className="text-xs font-semibold text-purple-700">
                  {city} · {highway || 'Highway / Area'}
                </p>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {name.trim() || 'Your Parking Place Name'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {address.trim() || 'Address will appear here'}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold">
                  {totalCapacity} slots
                </span>
                {facilities.restrooms && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">Washrooms</span>
                )}
                {facilities.restaurants && (
                  <span className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-700">Hotel/Food</span>
                )}
                {facilities.evCharging && (
                  <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">EV</span>
                )}
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                  {formatCurrency(hourly)}
                  <span className="text-xs font-normal text-slate-500"> / hr</span>
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {formatCurrency(daily)} / day
                </span>
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-bold hover:from-blue-700 hover:to-purple-700 shadow-sm inline-flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> Publish Parking Place
              </button>
              <p className="text-[11px] text-slate-400 text-center">
                Publishes immediately to Cities &amp; Highways maps in this demo.
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}

import { ArrowRight, MapPin, Search } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { ParkingCard } from '../../components/ParkingCard/ParkingCard';
import { HighwayScene } from '../../components/ThreeDScene/HighwayScene';
import { useParkly } from '../../context/ParklyContext';
import { INITIAL_HIGHWAY_SERVICES } from '../../data/seedData';
import type { VehicleType } from '../../types';

export function HomePage() {
  const { listings, navigate, setSearchPrefill, searchPrefill, loginDemo, currentUser } = useParkly();
  const [query, setQuery] = useState(searchPrefill.query);
  const [vehicleType, setVehicleType] = useState<VehicleType | 'all'>(searchPrefill.vehicleType);
  const [mapFilter, setMapFilter] = useState<'all' | 'city' | 'highway'>('all');

  const approvedListings = listings.filter((l) => l.approvalStatus === 'approved');
  const featuredListings = approvedListings.slice(0, 3);
  const totalBays = approvedListings.reduce((sum, l) => sum + l.totalCapacity, 0);
  const openBays = approvedListings.reduce((sum, l) => sum + l.availableSpaces, 0);
  const hotelAndWashroomCount = INITIAL_HIGHWAY_SERVICES.filter(
    (s) => s.category === 'hotel' || s.category === 'restroom'
  ).length;

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearchPrefill({
      ...searchPrefill,
      query: query.trim(),
      vehicleType,
    });
    navigate('cities');
  };

  return (
    <div className="pb-16 space-y-16">
      {/* Light Airy Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#F5F7FF] to-[#F8F9FE] border-b border-slate-200/70">
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-200/40 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -top-20 right-0 w-96 h-96 rounded-full bg-purple-200/35 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 right-1/3 w-80 h-60 rounded-full bg-pink-200/30 blur-3xl pointer-events-none"
        />

        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 pt-12 pb-14 relative space-y-8">
          <div className="max-w-3xl space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-white border border-purple-200 text-xs font-semibold text-purple-700 shadow-xs">
              Smart parking for cities &amp; highways
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-slate-900 leading-[1.08]">
              Park near you.{' '}
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                Stop smarter
              </span>{' '}
              on every highway.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Search parking slots in cities or along major highways with clean washrooms, hotels,
              food courts, and EV charging. Landowners can list empty space in under 2 minutes.
            </p>
          </div>

          {/* Primary Search Box */}
          <form
            onSubmit={handleSearch}
            className="bg-white rounded-2xl border border-slate-200 shadow-lg shadow-slate-200/50 p-3 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
          >
            <div className="md:col-span-5 relative">
              <MapPin className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Where do you want to park? (Bengaluru, NH-44, Chennai...)"
                className="w-full h-12 pl-10 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType | 'all')}
                className="w-full h-12 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800"
              >
                <option value="all">Any vehicle</option>
                <option value="car">Car / SUV</option>
                <option value="bike">Motorcycle</option>
                <option value="truck">Truck / Lorry</option>
                <option value="bus">Bus / Coach</option>
                <option value="commercial">Commercial Van</option>
              </select>
            </div>

            <div className="md:col-span-4 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 h-12 px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-sm"
              >
                <Search className="w-4 h-4" /> Find Parking
              </button>
              <button
                type="button"
                onClick={() => navigate('list-space')}
                className="h-12 px-4 rounded-xl bg-pink-50 text-pink-700 border border-pink-200 text-sm font-semibold hover:bg-pink-100 transition-colors whitespace-nowrap"
              >
                List Space
              </button>
            </div>
          </form>

          {/* Distinct Mode Cards: Cities vs Highways vs Owner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            <button
              type="button"
              onClick={() => navigate('cities')}
              className="group text-left rounded-2xl bg-white border border-blue-200/80 hover:border-blue-500 hover:shadow-md p-5 transition-all"
            >
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                Cities
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-2.5 group-hover:text-blue-700 transition-colors">
                City Parking
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Search nearby hubs, compare hourly rates, and pick your exact slot.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                Open City Map <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('highways')}
              className="group text-left rounded-2xl bg-white border border-purple-200/80 hover:border-purple-500 hover:shadow-md p-5 transition-all"
            >
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold">
                Highways
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-2.5 group-hover:text-purple-700 transition-colors">
                Highways &amp; Mobility Stops
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Hotels, clean washrooms, food courts, fuel, EV charging, and safe rest stops.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-purple-600">
                Explore Highways <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                currentUser?.role === 'owner' ? navigate('owner-dashboard') : loginDemo('owner')
              }
              className="group text-left rounded-2xl bg-white border border-pink-200/80 hover:border-pink-500 hover:shadow-md p-5 transition-all"
            >
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-pink-50 text-pink-700 text-xs font-semibold">
                Space Owners
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-2.5 group-hover:text-pink-700 transition-colors">
                Owner Login &amp; Upload
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Sign in as an owner, pin your location, set prices &amp; slots, and earn daily.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-pink-600">
                {currentUser?.role === 'owner' ? 'Open Owner Portal' : 'Try Owner Demo'}{' '}
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Live Interactive Map Section */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Live Interactive Map
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Zoom in, search any area, click a parking pin to view rates, route, or book slots.
            </p>
          </div>
          <div className="flex items-center gap-1.5 p-1 rounded-full bg-white border border-slate-200 shadow-xs w-fit">
            {([
              ['all', 'All'],
              ['city', 'Cities'],
              ['highway', 'Highways + Services'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMapFilter(id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  mapFilter === id
                    ? id === 'highway'
                      ? 'bg-purple-600 text-white'
                      : 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <ParklyMap
          listings={approvedListings}
          services={mapFilter === 'city' ? [] : INITIAL_HIGHWAY_SERVICES}
          accentMode={mapFilter === 'highway' ? 'highway' : 'city'}
          onViewDetails={(l) => navigate('parking-details', { parkingId: l.id })}
          onBookParking={(l) => navigate('booking', { parkingId: l.id })}
          heightClass="h-[480px]"
        />
      </section>

      {/* Attractive Interactive 3D Highway Mobility Hub Showcase */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-pink-50 border border-pink-200 text-[11px] font-semibold text-pink-700 mb-1.5">
              Interactive 3D Hub
            </span>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Explore a smart highway hub in 3D
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Drag to orbit, zoom into truck, bus, EV, bike, rest-stop &amp; fuel zones, or switch day/twilight lighting.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('mobility-hub')}
            className="px-4 py-2 rounded-full bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shadow-sm"
          >
            Open Full 3D Hub <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <HighwayScene compact onBookZone={() => navigate('cities')} />
      </section>

      {/* Compact Metrics Strip */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="text-3xl font-extrabold text-blue-600 tabular-nums">
              {approvedListings.length}
            </div>
            <div className="text-sm font-semibold text-slate-900 mt-1">Active locations</div>
            <div className="text-xs text-slate-500">Cities &amp; highway corridors</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-purple-600 tabular-nums">{openBays}</div>
            <div className="text-sm font-semibold text-slate-900 mt-1">Open slots right now</div>
            <div className="text-xs text-slate-500">Of {totalBays} managed bays</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-pink-600 tabular-nums">
              {hotelAndWashroomCount}
            </div>
            <div className="text-sm font-semibold text-slate-900 mt-1">Hotels &amp; washrooms</div>
            <div className="text-xs text-slate-500">Mapped along key highways</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums">4</div>
            <div className="text-sm font-semibold text-slate-900 mt-1">Major metro hubs</div>
            <div className="text-xs text-slate-500">Bengaluru · Hyderabad · Tirupati · Chennai</div>
          </div>
        </div>
      </section>

      {/* Featured Spots */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Popular right now</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Pick a space to inspect amenities, check distance, and reserve a slot.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('cities')}
            className="text-sm font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
          >
            View all locations <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredListings.map((listing) => (
            <ParkingCard
              key={listing.id}
              listing={listing}
              onViewDetails={() => navigate('parking-details', { parkingId: listing.id })}
              onBookNow={() => navigate('booking', { parkingId: listing.id })}
            />
          ))}
        </div>
      </section>

      {/* Simple 3-Step Flow */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 p-8 sm:p-10 text-white space-y-6">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Simple for drivers. Profitable for owners.
            </h2>
            <p className="text-sm sm:text-base text-white/85 mt-2">
              Everything works in three straightforward steps — built to be tested live in this demo.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                num: '01',
                title: 'Search a location',
                desc: 'Choose Cities or Highways, search any place, and filter by vehicle type, price, washrooms, hotels, or EV.',
              },
              {
                num: '02',
                title: 'Pick your exact slot',
                desc: 'View real-time availability on the map, pick one or more parking bays, and confirm with demo checkout.',
              },
              {
                num: '03',
                title: 'Owners list & earn',
                desc: 'Upload your lot address, drop a pin on the map, set slots and rates, and go live immediately.',
              },
            ].map((s) => (
              <div key={s.num} className="rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 p-5">
                <div className="text-xs font-bold text-white/80">{s.num}</div>
                <div className="text-base font-bold mt-1">{s.title}</div>
                <p className="text-xs text-white/85 mt-1.5 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('cities')}
              className="px-5 py-2.5 rounded-full bg-white text-blue-700 text-sm font-bold hover:bg-blue-50"
            >
              Browse Cities
            </button>
            <button
              type="button"
              onClick={() => navigate('highways')}
              className="px-5 py-2.5 rounded-full bg-white/15 border border-white/40 text-white text-sm font-semibold hover:bg-white/25"
            >
              Browse Highways
            </button>
            <button
              type="button"
              onClick={() => navigate('list-space')}
              className="px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Upload Your Space
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

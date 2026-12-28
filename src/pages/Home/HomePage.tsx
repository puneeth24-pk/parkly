import { ArrowRight, Building2, Compass, MapPin, ShieldCheck, Truck, Zap } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { ParkingCard } from '../../components/ParkingCard/ParkingCard';
import { HighwayScene } from '../../components/ThreeDScene/HighwayScene';
import { useParkly } from '../../context/ParklyContext';
import { PARKLY_IMAGES } from '../../data/seedData';
import type { VehicleType } from '../../types';

export function HomePage() {
  const { listings, navigate, setSearchPrefill, searchPrefill } = useParkly();
  const [query, setQuery] = useState(searchPrefill.query);
  const [vehicleType, setVehicleType] = useState<VehicleType | 'all'>(searchPrefill.vehicleType);
  const [arrival, setArrival] = useState(searchPrefill.arrival);

  const featuredListings = listings.filter((l) => l.approvalStatus === 'approved').slice(0, 3);
  const totalBays = listings.reduce((sum, l) => sum + l.totalCapacity, 0);
  const openBays = listings.reduce((sum, l) => sum + l.availableSpaces, 0);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearchPrefill({
      ...searchPrefill,
      query: query.trim(),
      vehicleType,
      arrival,
    });
    navigate('explore');
  };

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative pt-10 sm:pt-14 px-4 sm:px-6 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full bg-[#22E58B]/10 blur-[120px] pointer-events-none"
        />
        <div className="max-w-[1380px] mx-auto space-y-10 relative">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-medium tracking-wide text-[#22E58B]">
              Smart Highway Mobility &amp; Parking Infrastructure
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-extrabold tracking-tight text-white leading-[1.08] [text-wrap:balance]">
              Your Space. Their Stop. Everyone Wins.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Discover smarter highway parking, connect with available bays across major corridors,
              and transform unused land into dependable recurring revenue.
            </p>
          </div>

          {/* Unified Hero Search Bar */}
          <form
            onSubmit={handleSearch}
            className="glass-panel rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="hero-location" className="block text-xs font-medium text-slate-400">
                City, highway, or destination
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#22E58B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="hero-location"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Bengaluru, NH-44, Hyderabad, Tirupati..."
                  className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:border-[#22E58B]"
                />
              </div>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="hero-vehicle" className="block text-xs font-medium text-slate-400">
                Vehicle type
              </label>
              <select
                id="hero-vehicle"
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType | 'all')}
                className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white focus:border-[#22E58B]"
              >
                <option value="all">All Vehicles</option>
                <option value="truck">Heavy Truck</option>
                <option value="bus">Bus / Coach</option>
                <option value="car">Car / SUV</option>
                <option value="bike">Motorcycle</option>
                <option value="commercial">Commercial Van</option>
              </select>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="hero-date" className="block text-xs font-medium text-slate-400">
                Arrival date &amp; time
              </label>
              <input
                id="hero-date"
                type="datetime-local"
                value={arrival}
                onChange={(e) => setArrival(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#070B14] border border-white/15 text-xs text-white focus:border-[#22E58B]"
              />
            </div>

            <div className="md:col-span-4 flex flex-col sm:flex-row gap-2.5">
              <button
                type="submit"
                className="flex-1 h-11 px-4 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                Find Parking <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('list-space')}
                className="flex-1 h-11 px-4 rounded-xl border border-white/20 text-white text-sm font-semibold hover:bg-white/5 transition-colors whitespace-nowrap"
              >
                List Your Space
              </button>
            </div>
          </form>

          {/* Interactive 3D Highway Mobility Scene */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>Interactive 3D highway mobility preview · Click any parking zone or moving corridor</span>
              <button
                type="button"
                onClick={() => navigate('mobility-hub')}
                className="text-[#22E58B] font-medium hover:underline inline-flex items-center gap-1"
              >
                Open Full 3D Hub <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <HighwayScene
              compact
              onBookZone={() => navigate('explore')}
            />
          </div>

          {/* 4-column quantitative proof strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-white/10">
            {[
              { label: 'Active corridor hubs', value: `${listings.filter((l) => l.approvalStatus === 'approved').length}`, sub: 'Bengaluru · Hyderabad · Tirupati · Chennai' },
              { label: 'Total managed bays', value: `${totalBays}`, sub: 'Trucks, buses, cars & two-wheelers' },
              { label: 'Open right now', value: `${openBays}`, sub: 'Updated on every reservation' },
              { label: 'Highway corridors', value: '5', sub: 'NH-44 · NH-48 · NH-65 · NH-71 · ORR' },
            ].map((stat) => (
              <div key={stat.label} className="pt-4">
                <div className="text-3xl font-bold text-white font-mono tabular-nums">{stat.value}</div>
                <div className="text-sm font-medium text-slate-200 mt-0.5">{stat.label}</div>
                <div className="text-xs text-slate-500 mt-0.5">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Parking Locations */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Featured Highway Parking Hubs
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Sample verified hubs ready for instant bay selection and demo booking.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="text-sm font-medium text-[#22E58B] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            Explore all hubs <ArrowRight className="w-4 h-4" />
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

      {/* Asymmetric Ecosystem Section */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-white/10 bg-[#0F172A] flex flex-col">
          <div className="relative h-64 sm:h-72 overflow-hidden">
            <img
              src={PARKLY_IMAGES.mobilityAerialHero}
              alt="Monetize unused highway land with PARKLY"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/20 to-transparent" />
          </div>
          <div className="p-6 sm:p-8 flex flex-col flex-1 justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#22E58B]">For Landowners &amp; Operators</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1.5">
                Turn Unused Highway Space Into Reliable Income
              </h2>
              <p className="text-sm text-slate-300 mt-2.5 leading-relaxed max-w-xl">
                Register an open plot, restaurant yard, industrial strip, or private garage in seven
                guided steps. Set capacity by vehicle class, dynamic hourly or overnight tariffs,
                and accept reservations directly from the Owner Dashboard.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => navigate('list-space')}
                className="px-5 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978] transition-colors inline-flex items-center gap-2"
              >
                Start 7-Step Listing Wizard <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-1 gap-4">
          {[
            {
              icon: Truck,
              title: '01. Commercial Fleets & Freight',
              desc: 'Register trucks, sleeper buses, and LCVs once. Reserve adjacent overnight bays across corridors and track monthly expenses.',
              cta: 'Open Fleet Workspace',
              target: 'fleet-dashboard' as const,
            },
            {
              icon: Compass,
              title: '02. Highway Services Discovery',
              desc: 'Locate fuel islands, 240 kW EV fast chargers, food courts, restrooms, hotels, and emergency repair teams along your route.',
              cta: 'Find Highway Services',
              target: 'highway-services' as const,
            },
            {
              icon: Building2,
              title: '03. Platform Administration',
              desc: 'Review incoming parking listings, monitor reported hubs, manage user roles, and adjust platform fee rules from one console.',
              cta: 'View Admin Console',
              target: 'admin-dashboard' as const,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-white/10 bg-[#0F172A]/85 p-5 flex flex-col justify-between gap-4 hover:border-white/20 transition-colors"
              >
                <div>
                  <Icon className="w-5 h-5 text-[#22E58B] mb-2.5" />
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(item.target)}
                  className="text-xs font-medium text-[#22E58B] hover:underline inline-flex items-center gap-1 self-start"
                >
                  {item.cta} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security & Infrastructure Standards Strip */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-white/10 bg-[#0B1120] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#22E58B]" />
            <h3 className="text-base font-semibold text-white">Verified Security Facilities</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Filter every highway stop by CCTV coverage, staffed security gates, high-mast
              lighting, and emergency response access.
            </p>
          </div>
          <div className="space-y-2">
            <Zap className="w-5 h-5 text-[#22E58B]" />
            <h3 className="text-base font-semibold text-white">EV &amp; Multi-Vehicle Ready</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Separate bay categories prevent conflicts between 40-ft freight trailers, intercity
              coaches, electric SUVs, and touring bikes.
            </p>
          </div>
          <div className="space-y-2">
            <MapPin className="w-5 h-5 text-[#22E58B]" />
            <h3 className="text-base font-semibold text-white">Route-Aware Discovery</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Inspect parking pins directly on Google Maps, calculate driving distances via the
              Routes API, and jump straight into bay selection.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

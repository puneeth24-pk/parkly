import { ArrowRight, Phone, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { ParkingCard } from '../../components/ParkingCard/ParkingCard';
import { useParkly } from '../../context/ParklyContext';
import { INITIAL_HIGHWAY_SERVICES } from '../../data/seedData';
import type { HighwayServiceCategory } from '../../types';

const CORRIDORS = ['All Highways', 'NH-44', 'NH-48', 'NH-65', 'NH-71', 'NH-40', 'ORR'];

const AMENITY_FILTERS: Array<{
  id: HighwayServiceCategory | 'all';
  label: string;
  activeClass: string;
  idleClass: string;
}> = [
  {
    id: 'all',
    label: 'All Amenities',
    activeClass: 'bg-purple-600 text-white border-purple-600',
    idleClass: 'bg-white text-slate-700 border-slate-200 hover:border-purple-300',
  },
  {
    id: 'hotel',
    label: 'Hotels & Stays',
    activeClass: 'bg-pink-600 text-white border-pink-600',
    idleClass: 'bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100',
  },
  {
    id: 'restroom',
    label: 'Washrooms & Showers',
    activeClass: 'bg-blue-600 text-white border-blue-600',
    idleClass: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
  },
  {
    id: 'food_court',
    label: 'Food Courts',
    activeClass: 'bg-rose-600 text-white border-rose-600',
    idleClass: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
  },
  {
    id: 'restaurant',
    label: 'Restaurants',
    activeClass: 'bg-rose-500 text-white border-rose-500',
    idleClass: 'bg-white text-slate-700 border-slate-200 hover:border-rose-300',
  },
  {
    id: 'ev_charging',
    label: 'EV Charging',
    activeClass: 'bg-purple-600 text-white border-purple-600',
    idleClass: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
  },
  {
    id: 'petrol_station',
    label: 'Fuel & AdBlue',
    activeClass: 'bg-indigo-600 text-white border-indigo-600',
    idleClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100',
  },
  {
    id: 'rest_area',
    label: 'Rest Areas',
    activeClass: 'bg-sky-600 text-white border-sky-600',
    idleClass: 'bg-white text-slate-700 border-slate-200 hover:border-sky-300',
  },
  {
    id: 'repair',
    label: 'Repair & Towing',
    activeClass: 'bg-violet-600 text-white border-violet-600',
    idleClass: 'bg-white text-slate-700 border-slate-200 hover:border-violet-300',
  },
  {
    id: 'emergency',
    label: 'Emergency Help',
    activeClass: 'bg-red-600 text-white border-red-600',
    idleClass: 'bg-white text-slate-700 border-slate-200 hover:border-red-300',
  },
  {
    id: 'truck_parking',
    label: 'Truck Stops',
    activeClass: 'bg-blue-700 text-white border-blue-700',
    idleClass: 'bg-white text-slate-700 border-slate-200 hover:border-blue-300',
  },
];

const CATEGORY_TAG: Record<HighwayServiceCategory, { label: string; cls: string }> = {
  hotel: { label: 'Hotel', cls: 'bg-pink-50 text-pink-700' },
  restroom: { label: 'Washroom', cls: 'bg-blue-50 text-blue-700' },
  food_court: { label: 'Food Court', cls: 'bg-rose-50 text-rose-700' },
  restaurant: { label: 'Restaurant', cls: 'bg-rose-50 text-rose-700' },
  ev_charging: { label: 'EV Charge', cls: 'bg-purple-50 text-purple-700' },
  petrol_station: { label: 'Fuel', cls: 'bg-indigo-50 text-indigo-700' },
  rest_area: { label: 'Rest Area', cls: 'bg-sky-50 text-sky-700' },
  repair: { label: 'Repair', cls: 'bg-violet-50 text-violet-700' },
  emergency: { label: 'Emergency', cls: 'bg-red-50 text-red-700' },
  truck_parking: { label: 'Truck Stop', cls: 'bg-blue-50 text-blue-700' },
};

export function HighwaysPage() {
  const { listings, navigate } = useParkly();
  const [corridor, setCorridor] = useState<string>('All Highways');
  const [category, setCategory] = useState<HighwayServiceCategory | 'all'>('all');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [focusCenter, setFocusCenter] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);

  const highwayListings = useMemo(() => {
    return listings
      .filter((l) => l.approvalStatus === 'approved')
      .filter((l) => {
        if (corridor === 'All Highways') return true;
        return l.highway.toUpperCase().includes(corridor.toUpperCase());
      });
  }, [listings, corridor]);

  const filteredServices = useMemo(() => {
    return INITIAL_HIGHWAY_SERVICES.filter((s) => {
      if (corridor !== 'All Highways' && !s.highway.toUpperCase().includes(corridor.toUpperCase())) {
        return false;
      }
      if (category !== 'all' && s.category !== category) return false;
      return true;
    });
  }, [corridor, category]);

  const hotelCount = INITIAL_HIGHWAY_SERVICES.filter((s) => s.category === 'hotel').length;
  const washroomCount = INITIAL_HIGHWAY_SERVICES.filter((s) => s.category === 'restroom').length;
  const evCount = INITIAL_HIGHWAY_SERVICES.filter((s) => s.category === 'ev_charging').length;

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 border border-purple-100 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-purple-700 uppercase tracking-wider">
            Highway Mobility Network
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Highways, hotels, washrooms &amp; safe stops
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Plan every highway stop across NH-44, NH-48, NH-65, NH-71, NH-40, and ORR — find
            clean washrooms, hotels, food courts, fuel, EV charging, repair bays, and parking together.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-3 rounded-2xl bg-white border border-pink-100 shadow-sm text-center min-w-[92px]">
            <div className="text-xl font-extrabold text-pink-600">{hotelCount}</div>
            <div className="text-[11px] text-slate-500 font-medium">Hotels</div>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-white border border-blue-100 shadow-sm text-center min-w-[92px]">
            <div className="text-xl font-extrabold text-blue-600">{washroomCount}</div>
            <div className="text-[11px] text-slate-500 font-medium">Washrooms</div>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-white border border-purple-100 shadow-sm text-center min-w-[92px]">
            <div className="text-xl font-extrabold text-purple-600">{evCount}+</div>
            <div className="text-[11px] text-slate-500 font-medium">EV Hubs</div>
          </div>
          <button
            type="button"
            onClick={() => navigate('cities')}
            className="px-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm font-semibold text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1.5"
          >
            City Parking <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Highway Corridor Selector */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {CORRIDORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCorridor(c);
                setFocusCenter(null);
              }}
              className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                corridor === c
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Mobility Amenity Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {AMENITY_FILTERS.map((f) => {
            const active = category === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategory(f.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                  active ? f.activeClass : f.idleClass
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Highway Map + Amenity List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7">
          <ParklyMap
            listings={highwayListings}
            services={filteredServices}
            accentMode="highway"
            selectedParkingId={selectedPinId}
            focusCenter={focusCenter}
            onSelectParking={(l) => setSelectedPinId(l.id)}
            onViewDetails={(l) => navigate('parking-details', { parkingId: l.id })}
            onBookParking={(l) => navigate('booking', { parkingId: l.id })}
            heightClass="h-[560px]"
          />
        </div>

        <div className="xl:col-span-5 space-y-3 max-h-[585px] overflow-y-auto pr-1">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-slate-900">
              Mobility stops &amp; amenities ({filteredServices.length})
            </h2>
            <span className="text-xs text-slate-500">Click to focus map</span>
          </div>

          {filteredServices.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No amenities match this highway and filter. Try choosing All Highways.
            </div>
          ) : (
            filteredServices.map((srv) => {
              const badge = CATEGORY_TAG[srv.category];
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() =>
                    setFocusCenter({
                      lat: srv.coordinates.lat,
                      lng: srv.coordinates.lng,
                      zoom: 14,
                    })
                  }
                  className="w-full text-left rounded-2xl bg-white border border-slate-200 hover:border-purple-300 hover:shadow-sm p-4 space-y-2 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className={`px-2 py-0.5 rounded-full font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <span className="text-slate-500 font-medium">
                          {srv.highway} · {srv.city}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{srv.name}</h3>
                    </div>
                    <span className="text-xs font-semibold text-slate-700 flex items-center gap-1 shrink-0">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                      {srv.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{srv.address}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                    <span>{srv.openHours}</span>
                    {srv.phone && (
                      <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                        <Phone className="w-3 h-3" /> {srv.phone}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-purple-700 font-medium">
                    {srv.amenities.join(' · ')}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Highway Parking Hubs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Highway parking hubs ({highwayListings.length})
            </h2>
            <p className="text-sm text-slate-500">
              Reserve overnight truck, bus, car, or EV bays directly along your corridor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('list-space')}
            className="text-sm font-semibold text-purple-700 hover:underline"
          >
            Add a highway stop
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {highwayListings.map((listing) => (
            <ParkingCard
              key={listing.id}
              listing={listing}
              onViewDetails={() => navigate('parking-details', { parkingId: listing.id })}
              onBookNow={() => navigate('booking', { parkingId: listing.id })}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

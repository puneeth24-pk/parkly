import { ArrowRight, Navigation, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { ParkingCard } from '../../components/ParkingCard/ParkingCard';
import { useParkly } from '../../context/ParklyContext';
import { CITY_CENTERS, formatCurrency, haversineKm } from '../../services/googleMaps';
import type { ParkingListing, VehicleType } from '../../types';

const CITY_LIST = ['All Cities', 'Bengaluru', 'Hyderabad', 'Tirupati', 'Chennai'];

export function CitiesPage() {
  const { listings, navigate, searchPrefill } = useParkly();
  const [city, setCity] = useState<string>('All Cities');
  const [query, setQuery] = useState(searchPrefill.query || '');
  const [vehicleType, setVehicleType] = useState<VehicleType | 'all'>(searchPrefill.vehicleType || 'all');
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [maxRate, setMaxRate] = useState(150);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [focusCenter, setFocusCenter] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);
  const [routeTarget, setRouteTarget] = useState<ParkingListing | null>(null);

  const cityResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings
      .filter((l) => l.approvalStatus === 'approved')
      .filter((l) => {
        if (city !== 'All Cities' && l.city !== city) return false;
        if (vehicleType !== 'all' && !l.vehicleTypes.includes(vehicleType)) return false;
        if (onlyOpen && (l.availableSpaces <= 0 || l.temporaryUnavailable)) return false;
        if (l.pricing.hourly > maxRate) return false;
        if (q) {
          const hay = `${l.name} ${l.city} ${l.highway} ${l.address}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((l) => ({
        listing: l,
        distanceKm: userLocation ? haversineKm(userLocation, l.coordinates) : undefined,
      }))
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }, [listings, city, query, vehicleType, onlyOpen, maxRate, userLocation]);

  const handleCityPick = (c: string) => {
    setCity(c);
    setSelectedPinId(null);
    setRouteTarget(null);
    if (c === 'All Cities') {
      setFocusCenter(null);
    } else if (CITY_CENTERS[c]) {
      setFocusCenter({ lat: CITY_CENTERS[c].lat, lng: CITY_CENTERS[c].lng, zoom: 11 });
      setUserLocation(CITY_CENTERS[c]);
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            City Parking
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Find parking in your city
          </h1>
          <p className="text-sm text-slate-500">
            Enter a location or select a city to compare open slots, hourly prices, and book instantly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('highways')}
          className="px-4 py-2.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-sm font-semibold hover:bg-purple-100 inline-flex items-center gap-1.5 self-start md:self-auto"
        >
          Switch to Highways <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* City Tabs + Search Row */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {CITY_LIST.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => handleCityPick(c)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors border ${
                city === c
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search neighborhood, hub name, or landmark..."
              className="w-full h-11 pl-10 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500"
            />
          </div>

          <select
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value as VehicleType | 'all')}
            className="md:col-span-3 h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800"
          >
            <option value="all">All vehicles</option>
            <option value="car">Car / SUV</option>
            <option value="bike">Motorcycle</option>
            <option value="truck">Truck / Lorry</option>
            <option value="bus">Bus / Coach</option>
            <option value="commercial">Commercial Van</option>
          </select>

          <div className="md:col-span-2 px-1">
            <div className="flex justify-between text-[11px] text-slate-500 font-medium">
              <span>Max/hr</span>
              <span className="text-slate-900 font-semibold">{formatCurrency(maxRate)}</span>
            </div>
            <input
              type="range"
              min={30}
              max={150}
              step={5}
              value={maxRate}
              onChange={(e) => setMaxRate(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <label className="md:col-span-2 inline-flex items-center justify-end gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOpen}
              onChange={(e) => setOnlyOpen(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            Open slots only
          </label>
        </div>
      </div>

      {/* Split Map + Results */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-6 space-y-4 order-2 xl:order-1">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span className="font-medium text-slate-700">
              {cityResults.length} parking {cityResults.length === 1 ? 'place' : 'places'} found
              {userLocation ? ' · sorted by distance' : ''}
            </span>
            <button
              type="button"
              onClick={() => navigate('list-space')}
              className="text-blue-600 font-semibold hover:underline"
            >
              Own a space in {city === 'All Cities' ? 'your city' : city}? List it
            </button>
          </div>

          {cityResults.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
              <p className="text-base font-semibold text-slate-900">No parking matches your filters</p>
              <p className="text-sm text-slate-500">Try selecting All Cities or raising your max hourly rate.</p>
              <button
                type="button"
                onClick={() => {
                  setCity('All Cities');
                  setQuery('');
                  setVehicleType('all');
                  setMaxRate(150);
                  setOnlyOpen(false);
                  setFocusCenter(null);
                }}
                className="px-4 py-2 rounded-full bg-blue-600 text-white text-xs font-semibold"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {cityResults.map(({ listing, distanceKm }) => (
                <div key={listing.id} className="space-y-1.5">
                  <ParkingCard
                    listing={listing}
                    distanceKm={distanceKm}
                    compact
                    selected={selectedPinId === listing.id}
                    onViewDetails={() => navigate('parking-details', { parkingId: listing.id })}
                    onBookNow={() => navigate('booking', { parkingId: listing.id })}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPinId(listing.id);
                      setRouteTarget(listing);
                      setFocusCenter({
                        lat: listing.coordinates.lat,
                        lng: listing.coordinates.lng,
                        zoom: 13,
                      });
                    }}
                    className="w-full py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:text-blue-700 inline-flex items-center justify-center gap-1"
                  >
                    <Navigation className="w-3 h-3" /> Show on map &amp; route
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-6 order-1 xl:order-2 xl:sticky xl:top-20">
          <ParklyMap
            listings={cityResults.map((x) => x.listing)}
            selectedParkingId={selectedPinId}
            accentMode="city"
            focusCenter={focusCenter}
            userLocation={userLocation}
            onUserLocation={(loc) => {
              setUserLocation(loc);
              setFocusCenter({ lat: loc.lat, lng: loc.lng, zoom: 12 });
            }}
            onSelectParking={(l) => setSelectedPinId(l.id)}
            onViewDetails={(l) => navigate('parking-details', { parkingId: l.id })}
            onBookParking={(l) => navigate('booking', { parkingId: l.id })}
            routeOrigin={routeTarget ? userLocation : null}
            routeDestination={routeTarget?.coordinates ?? null}
            heightClass="h-[580px]"
          />
        </div>
      </div>
    </div>
  );
}

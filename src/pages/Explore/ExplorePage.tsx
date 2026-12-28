import { ArrowLeftRight, List, Map as MapIcon, Navigation, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { ParkingCard } from '../../components/ParkingCard/ParkingCard';
import { useParkly } from '../../context/ParklyContext';
import { CITY_CENTERS, formatCurrency, haversineKm } from '../../services/googleMaps';
import type { ParkingListing, VehicleType } from '../../types';

export function ExplorePage() {
  const { listings, searchPrefill, navigate, compareIds, toggleCompare, clearCompare } = useParkly();

  const [query, setQuery] = useState(searchPrefill.query);
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [vehicleFilter, setVehicleFilter] = useState<VehicleType | 'all'>(searchPrefill.vehicleType);
  const [maxPrice, setMaxPrice] = useState<number>(150);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [requireEv, setRequireEv] = useState(false);
  const [requireWashroom, setRequireWashroom] = useState(false);
  const [requireSecurity, setRequireSecurity] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'list' | 'map'>('split');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(CITY_CENTERS.Bengaluru);
  const [routeTarget, setRouteTarget] = useState<ParkingListing | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings
      .filter((l) => l.approvalStatus === 'approved')
      .filter((l) => {
        if (cityFilter !== 'all' && l.city !== cityFilter) return false;
        if (vehicleFilter !== 'all' && !l.vehicleTypes.includes(vehicleFilter)) return false;
        if (l.pricing.hourly > maxPrice) return false;
        if (onlyAvailable && (l.availableSpaces <= 0 || l.temporaryUnavailable)) return false;
        if (requireSecurity && !l.facilities.security) return false;
        if (requireEv && !l.facilities.evCharging) return false;
        if (requireWashroom && !l.facilities.restrooms) return false;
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
  }, [listings, query, cityFilter, vehicleFilter, maxPrice, onlyAvailable, requireSecurity, requireEv, requireWashroom, userLocation]);

  const compareListings = useMemo(() => listings.filter((l) => compareIds.includes(l.id)), [listings, compareIds]);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Explore All</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">All parking spaces</h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">{filtered.length} open places found</p>
        </div>

        <div className="flex items-center p-1 rounded-full bg-white border border-slate-200 shadow-xs w-fit">
          {([
            ['split', 'Split', ArrowLeftRight],
            ['list', 'List', List],
            ['map', 'Map', MapIcon],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                viewMode === id ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search place, city, or highway..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
          <select
            value={cityFilter}
            onChange={(e) => {
              const c = e.target.value;
              setCityFilter(c);
              if (c !== 'all' && CITY_CENTERS[c]) setUserLocation(CITY_CENTERS[c]);
            }}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
          >
            <option value="all">All Cities</option>
            <option value="Bengaluru">Bengaluru</option>
            <option value="Hyderabad">Hyderabad</option>
            <option value="Tirupati">Tirupati</option>
            <option value="Chennai">Chennai</option>
          </select>
          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value as VehicleType | 'all')}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
          >
            <option value="all">All Vehicles</option>
            <option value="car">Car / SUV</option>
            <option value="bike">Motorcycle</option>
            <option value="truck">Truck</option>
            <option value="bus">Bus</option>
          </select>
          <div className="px-1">
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Max/hr</span>
              <span className="font-semibold text-slate-900">{formatCurrency(maxPrice)}</span>
            </div>
            <input
              type="range"
              min={30}
              max={150}
              step={5}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-2 border-t border-slate-100">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} className="accent-blue-600" />
            Open now
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={requireWashroom} onChange={(e) => setRequireWashroom(e.target.checked)} className="accent-blue-600" />
            Washrooms
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={requireEv} onChange={(e) => setRequireEv(e.target.checked)} className="accent-purple-600" />
            EV Charging
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={requireSecurity} onChange={(e) => setRequireSecurity(e.target.checked)} className="accent-blue-600" />
            24/7 Security
          </label>
        </div>
      </div>

      {compareIds.length > 0 && (
        <div className="rounded-2xl border border-purple-200 bg-purple-50 px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-purple-900">
            {compareIds.length} place(s) selected to compare
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={clearCompare} className="text-xs text-purple-700 hover:underline">Clear</button>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="px-3.5 py-1.5 rounded-full bg-purple-600 text-white text-xs font-semibold"
            >
              Compare
            </button>
          </div>
        </div>
      )}

      <div className={`grid gap-6 ${viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'}`}>
        {viewMode !== 'map' && (
          <div className={`${viewMode === 'split' ? 'xl:col-span-6 order-2 xl:order-1' : ''}`}>
            <div className={`grid gap-4 ${viewMode === 'list' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {filtered.map(({ listing, distanceKm }) => (
                <div key={listing.id} className="space-y-1.5">
                  <ParkingCard
                    listing={listing}
                    distanceKm={distanceKm}
                    compact={viewMode === 'split'}
                    selected={selectedPinId === listing.id}
                    comparing={compareIds.includes(listing.id)}
                    onToggleCompare={() => toggleCompare(listing.id)}
                    onViewDetails={() => navigate('parking-details', { parkingId: listing.id })}
                    onBookNow={() => navigate('booking', { parkingId: listing.id })}
                  />
                  {viewMode === 'split' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPinId(listing.id);
                        setRouteTarget(listing);
                      }}
                      className="w-full py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:text-blue-700 inline-flex items-center justify-center gap-1"
                    >
                      <Navigation className="w-3 h-3" /> Route on map
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {viewMode !== 'list' && (
          <div className={`${viewMode === 'split' ? 'xl:col-span-6 order-1 xl:order-2 xl:sticky xl:top-20 xl:self-start' : ''}`}>
            <ParklyMap
              listings={filtered.map((x) => x.listing)}
              selectedParkingId={selectedPinId}
              onSelectParking={(l) => {
                setSelectedPinId(l.id);
                setRouteTarget(l);
              }}
              onViewDetails={(l) => navigate('parking-details', { parkingId: l.id })}
              onBookParking={(l) => navigate('booking', { parkingId: l.id })}
              userLocation={userLocation}
              onUserLocation={setUserLocation}
              routeOrigin={routeTarget ? userLocation : null}
              routeDestination={routeTarget?.coordinates ?? null}
              heightClass={viewMode === 'map' ? 'h-[620px]' : 'h-[560px]'}
            />
          </div>
        )}
      </div>

      {compareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="w-full max-w-4xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Compare parking places</h2>
              <button type="button" onClick={() => setCompareOpen(false)} className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[540px]">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="py-2 pr-4 text-slate-400">Attribute</th>
                    {compareListings.map((l) => (
                      <th key={l.id} className="py-2 px-3 text-slate-900 font-bold">{l.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 text-slate-500">Hourly / Daily</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 font-semibold text-blue-700">
                        {formatCurrency(l.pricing.hourly)} / {formatCurrency(l.pricing.daily)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-500">Open Slots</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 text-slate-900 font-semibold">
                        {l.availableSpaces} / {l.totalCapacity}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-500">Washrooms / EV</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 text-slate-700">
                        {l.facilities.restrooms ? 'Washroom' : '—'} · {l.facilities.evCharging ? 'EV' : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 text-slate-500">Book</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareOpen(false);
                            navigate('booking', { parkingId: l.id });
                          }}
                          className="px-3 py-1.5 rounded-full bg-blue-600 text-white font-semibold"
                        >
                          Book Slots
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

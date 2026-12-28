import {
  ArrowLeftRight,
  Map as MapIcon,
  List,
  Navigation,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { ParkingCard } from '../../components/ParkingCard/ParkingCard';
import { useParkly } from '../../context/ParklyContext';
import { CITY_CENTERS, formatCurrency, haversineKm } from '../../services/googleMaps';
import type { ParkingListing, VehicleType } from '../../types';

export function ExplorePage() {
  const {
    listings,
    searchPrefill,
    navigate,
    compareIds,
    toggleCompare,
    clearCompare,
  } = useParkly();

  const [query, setQuery] = useState(searchPrefill.query);
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [vehicleFilter, setVehicleFilter] = useState<VehicleType | 'all'>(
    searchPrefill.vehicleType
  );
  const [maxPrice, setMaxPrice] = useState<number>(150);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [requireSecurity, setRequireSecurity] = useState(false);
  const [requireEv, setRequireEv] = useState(false);
  const [requireCctv, setRequireCctv] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'list' | 'map'>('split');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(
    CITY_CENTERS.Bengaluru
  );
  const [routeTarget, setRouteTarget] = useState<ParkingListing | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings
      .filter((l) => l.approvalStatus === 'approved')
      .filter((l) => {
        if (cityFilter !== 'all' && l.city !== cityFilter) return false;
        if (vehicleFilter !== 'all' && !l.vehicleTypes.includes(vehicleFilter)) return false;
        if (l.pricing.hourly > maxPrice) return false;
        if (onlyAvailable && (l.availableSpaces <= 0 || l.temporaryUnavailable)) return false;
        if (l.totalCapacity < minCapacity) return false;
        if (requireSecurity && !l.facilities.security) return false;
        if (requireEv && !l.facilities.evCharging) return false;
        if (requireCctv && !l.facilities.cctv) return false;
        if (q) {
          const hay = `${l.name} ${l.city} ${l.highway} ${l.address} ${l.ownerName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((l) => ({
        listing: l,
        distanceKm: userLocation ? haversineKm(userLocation, l.coordinates) : undefined,
      }))
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }, [
    listings,
    query,
    cityFilter,
    vehicleFilter,
    maxPrice,
    onlyAvailable,
    minCapacity,
    requireSecurity,
    requireEv,
    requireCctv,
    userLocation,
  ]);

  const compareListings = useMemo(
    () => listings.filter((l) => compareIds.includes(l.id)),
    [listings, compareIds]
  );

  const resetFilters = () => {
    setQuery('');
    setCityFilter('all');
    setVehicleFilter('all');
    setMaxPrice(150);
    setOnlyAvailable(false);
    setMinCapacity(0);
    setRequireSecurity(false);
    setRequireEv(false);
    setRequireCctv(false);
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header & view switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#22E58B]">Parking Discovery</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Explore Highway Parking Spaces
          </h1>
          <p className="text-sm text-slate-400 mt-1 tabular-nums">
            Showing {filtered.length} space(s) across Bengaluru, Hyderabad, Tirupati &amp; Chennai
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="h-9 px-3 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:border-white/30 inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {filtersOpen ? 'Hide Filters' : 'Show Filters'}
          </button>

          <div className="flex items-center p-1 rounded-lg bg-[#0F172A] border border-white/10">
            {[
              { id: 'split', label: 'Split', icon: ArrowLeftRight },
              { id: 'list', label: 'List', icon: List },
              { id: 'map', label: 'Map', icon: MapIcon },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id as 'split' | 'list' | 'map')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                    viewMode === m.id
                      ? 'bg-[#22E58B] text-[#05130C]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {m.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      {filtersOpen && (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by hub name, city, or highway (e.g. NH-44)..."
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <select
              value={cityFilter}
              onChange={(e) => {
                const c = e.target.value;
                setCityFilter(c);
                if (c !== 'all' && CITY_CENTERS[c]) setUserLocation(CITY_CENTERS[c]);
              }}
              className="h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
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
              className="h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            >
              <option value="all">All Vehicle Types</option>
              <option value="truck">Heavy Truck / Lorry</option>
              <option value="bus">Bus / Coach</option>
              <option value="car">Car / SUV</option>
              <option value="bike">Motorcycle</option>
              <option value="commercial">Commercial Van</option>
            </select>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                <span>Max price/hr</span>
                <span className="text-white">{formatCurrency(maxPrice)}</span>
              </div>
              <input
                type="range"
                min={30}
                max={150}
                step={5}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#22E58B]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-slate-300">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="accent-[#22E58B]"
                />
                Available now
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireSecurity}
                  onChange={(e) => setRequireSecurity(e.target.checked)}
                  className="accent-[#22E58B]"
                />
                24/7 Security
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireCctv}
                  onChange={(e) => setRequireCctv(e.target.checked)}
                  className="accent-[#22E58B]"
                />
                CCTV
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireEv}
                  onChange={(e) => setRequireEv(e.target.checked)}
                  className="accent-[#22E58B]"
                />
                EV Charging
              </label>
              <label className="inline-flex items-center gap-2">
                <span className="text-slate-400">Min bays:</span>
                <select
                  value={minCapacity}
                  onChange={(e) => setMinCapacity(Number(e.target.value))}
                  className="h-7 px-2 rounded bg-[#070B14] border border-white/15 text-xs text-white font-mono"
                >
                  <option value={0}>Any</option>
                  <option value={50}>50+</option>
                  <option value={100}>100+</option>
                  <option value={150}>150+</option>
                </select>
              </label>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-[#22E58B] hover:underline"
            >
              Reset filters
            </button>
          </div>
        </div>
      )}

      {/* Compare Bar */}
      {compareIds.length > 0 && (
        <div className="rounded-xl border border-[#22E58B]/40 bg-[#22E58B]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-white">
            <span className="font-semibold">{compareIds.length}</span> location(s) selected to compare
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearCompare}
              className="px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="px-3.5 py-1.5 rounded-lg bg-[#22E58B] text-[#05130C] text-xs font-semibold hover:bg-[#18C978]"
            >
              Compare Side by Side
            </button>
          </div>
        </div>
      )}

      {/* Main Split / List / Map Layout */}
      <div
        className={`grid gap-6 ${
          viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {viewMode !== 'map' && (
          <div
            className={`${
              viewMode === 'split' ? 'xl:col-span-6 order-2 xl:order-1' : ''
            } space-y-4`}
          >
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-12 text-center space-y-3">
                <p className="text-base font-semibold text-white">No parking spaces match these filters</p>
                <p className="text-sm text-slate-400">
                  Try widening your max hourly rate or clearing facility requirements.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-lg bg-[#22E58B] text-[#05130C] text-xs font-semibold"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div
                className={`grid gap-4 ${
                  viewMode === 'list' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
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
                        className="w-full py-1.5 rounded-lg border border-white/10 text-[11px] text-slate-300 hover:border-[#22E58B]/60 hover:text-[#22E58B] inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <Navigation className="w-3 h-3" /> Highlight route on map
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {viewMode !== 'list' && (
          <div
            className={`${
              viewMode === 'split' ? 'xl:col-span-6 order-1 xl:order-2 xl:sticky xl:top-20 xl:self-start' : ''
            } space-y-2`}
          >
            <ParklyMap
              listings={filtered.map((x) => x.listing)}
              selectedParkingId={selectedPinId}
              onSelectParking={(l) => {
                setSelectedPinId(l.id);
                setRouteTarget(l);
              }}
              onBookParking={(l) => navigate('booking', { parkingId: l.id })}
              userLocation={userLocation}
              onUserLocation={setUserLocation}
              routeOrigin={routeTarget ? userLocation : null}
              routeDestination={routeTarget?.coordinates ?? null}
              heightClass={viewMode === 'map' ? 'h-[640px]' : 'h-[580px]'}
            />
            {routeTarget && (
              <div className="flex items-center justify-between text-xs text-slate-300 px-1">
                <span>
                  Route highlighted to <strong className="text-white">{routeTarget.name}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setRouteTarget(null)}
                  className="text-[#22E58B] hover:underline"
                >
                  Clear route
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Comparison Modal */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-4xl rounded-2xl bg-[#0B1222] border border-white/15 overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Compare Parking Hubs</h2>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="py-2 pr-4 text-xs text-slate-400 font-medium">Attribute</th>
                    {compareListings.map((l) => (
                      <th key={l.id} className="py-2 px-3 text-white font-semibold">
                        {l.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  <tr>
                    <td className="py-2.5 text-slate-400">City &amp; Highway</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 text-slate-200">{l.city} · {l.highway}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-400">Hourly Rate</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 font-mono tabular-nums text-[#22E58B] font-semibold">
                        {formatCurrency(l.pricing.hourly)} / hr
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-400">Daily / Overnight</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 font-mono tabular-nums text-slate-200">
                        {formatCurrency(l.pricing.daily)} / {formatCurrency(l.pricing.overnight)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-400">Availability</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 font-mono tabular-nums text-white">
                        {l.availableSpaces} / {l.totalCapacity} open
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-400">EV Charging</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 text-slate-200">
                        {l.facilities.evCharging ? 'Yes' : 'No'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-400">Security &amp; CCTV</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 text-slate-200">
                        {l.facilities.security ? 'Guard' : '—'} · {l.facilities.cctv ? 'CCTV' : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-400">Rating</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-2.5 px-3 font-mono text-amber-300">
                        {l.rating.toFixed(1)} ({l.reviewCount})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 text-slate-400">Action</td>
                    {compareListings.map((l) => (
                      <td key={l.id} className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareOpen(false);
                            navigate('booking', { parkingId: l.id });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#22E58B] text-[#05130C] font-semibold hover:bg-[#18C978]"
                        >
                          Book Bay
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

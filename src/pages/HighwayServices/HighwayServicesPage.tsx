import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  BedDouble,
  Coffee,
  Droplets,
  Fuel,
  MapPin,
  Phone,
  ShieldAlert,
  Star,
  Truck,
  Utensils,
  Wrench,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { useParkly } from '../../context/ParklyContext';
import { INITIAL_HIGHWAY_SERVICES } from '../../data/seedData';
import { CITY_CENTERS, getGoogleMapsApiKey, isQuotaOrAuthError } from '../../services/googleMaps';
import type { HighwayServiceCategory, HighwayServiceItem } from '../../types';

const SERVICE_CATEGORIES: Array<{
  id: HighwayServiceCategory | 'all';
  label: string;
  googleType?: string;
  icon: typeof Utensils;
}> = [
  { id: 'all', label: 'All Services', icon: MapPin },
  { id: 'restaurant', label: 'Restaurants', googleType: 'restaurant', icon: Utensils },
  { id: 'food_court', label: 'Food Courts', googleType: 'cafe', icon: Coffee },
  { id: 'petrol_station', label: 'Petrol Stations', googleType: 'gas_station', icon: Fuel },
  { id: 'ev_charging', label: 'EV Charging', googleType: 'electric_vehicle_charging_station', icon: Zap },
  { id: 'restroom', label: 'Restrooms', icon: Droplets },
  { id: 'hotel', label: 'Hotels', googleType: 'hotel', icon: BedDouble },
  { id: 'rest_area', label: 'Rest Areas', googleType: 'rest_stop', icon: Coffee },
  { id: 'repair', label: 'Vehicle Repair', googleType: 'car_repair', icon: Wrench },
  { id: 'emergency', label: 'Emergency', googleType: 'hospital', icon: ShieldAlert },
  { id: 'truck_parking', label: 'Truck Parking', googleType: 'parking', icon: Truck },
];

/**
 * Queries Places API (New) searchNearby when a live Maps key is available.
 */
function PlacesLiveFetcher({
  city,
  category,
  onResults,
}: {
  city: string;
  category: HighwayServiceCategory | 'all';
  onResults: (items: HighwayServiceItem[]) => void;
}) {
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    const meta = SERVICE_CATEGORIES.find((c) => c.id === category);
    if (!placesLib || !meta?.googleType) return;

    let cancelled = false;
    const center = CITY_CENTERS[city] ?? CITY_CENTERS.Bengaluru;

    placesLib.Place.searchNearby({
      fields: ['id', 'displayName', 'location', 'formattedAddress', 'rating', 'googleMapsURI'],
      locationRestriction: { center, radius: 18000 },
      includedPrimaryTypes: [meta.googleType],
      maxResultCount: 6,
    })
      .then(({ places }) => {
        if (cancelled || !places?.length) return;
        const mapped: HighwayServiceItem[] = places
          .filter((p) => p.location)
          .map((p) => ({
            id: `gp-${p.id}`,
            name: p.displayName || 'Highway Service',
            category: category === 'all' ? 'rest_area' : category,
            city,
            highway: center.highway,
            address: p.formattedAddress || `${city} highway corridor`,
            coordinates: { lat: p.location!.lat(), lng: p.location!.lng() },
            rating: p.rating ?? 4.2,
            openHours: 'Check listing hours',
            amenities: ['Google Places result'],
            source: 'google_places',
            googleMapsUri: p.googleMapsURI ?? undefined,
          }));
        onResults(mapped);
      })
      .catch((err: unknown) => {
        if (isQuotaOrAuthError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, city, category, onResults]);

  return null;
}

export function HighwayServicesPage() {
  const { listings, navigate } = useParkly();
  const [city, setCity] = useState<string>('all');
  const [category, setCategory] = useState<HighwayServiceCategory | 'all'>('all');
  const [livePlaces, setLivePlaces] = useState<HighwayServiceItem[]>([]);
  const apiKey = getGoogleMapsApiKey();

  const mergedServices = useMemo(() => {
    const base = [...livePlaces, ...INITIAL_HIGHWAY_SERVICES];
    return base.filter((s) => {
      if (city !== 'all' && s.city !== city) return false;
      if (category !== 'all' && s.category !== category) return false;
      return true;
    });
  }, [livePlaces, city, category]);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {apiKey && city !== 'all' && category !== 'all' && (
        <APIProvider apiKey={apiKey} language="en" region="IN">
          <PlacesLiveFetcher city={city} category={category} onResults={setLivePlaces} />
        </APIProvider>
      )}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#22E58B]">Corridor Support Network</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Highway Services Discovery
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Find dining, fuel stations, EV chargers, restrooms, hotels, repair bays, and emergency
            posts near every PARKLY corridor hub.
          </p>
        </div>

        <select
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            setLivePlaces([]);
          }}
          className="h-10 px-3 rounded-lg bg-[#0F172A] border border-white/15 text-sm text-white self-start md:self-auto"
        >
          <option value="all">All Corridors</option>
          <option value="Bengaluru">Bengaluru (NH-44 / NH-48)</option>
          <option value="Hyderabad">Hyderabad (ORR / NH-65)</option>
          <option value="Tirupati">Tirupati (NH-71 / NH-40)</option>
          <option value="Chennai">Chennai (NH-48 / NH-16)</option>
        </select>
      </div>

      {/* Category filter buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {SERVICE_CATEGORIES.map((c) => {
          const Icon = c.icon;
          const active = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.id);
                setLivePlaces([]);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'bg-[#22E58B] text-[#05130C] border-[#22E58B] font-semibold'
                  : 'bg-[#0F172A] text-slate-300 border-white/10 hover:border-white/25 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 space-y-3 max-h-[600px] overflow-y-auto pr-1">
          {mergedServices.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0F172A] p-8 text-center text-sm text-slate-400">
              No highway services match this city/category combination yet.
            </div>
          ) : (
            mergedServices.map((srv) => (
              <article
                key={srv.id}
                className="rounded-xl border border-white/10 bg-[#0F172A] p-4 space-y-2 hover:border-white/20 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#22E58B] capitalize">
                      {srv.category.replace('_', ' ')} · {srv.city} · {srv.highway}
                    </p>
                    <h3 className="text-sm font-semibold text-white mt-0.5">{srv.name}</h3>
                  </div>
                  <span className="font-mono text-xs text-amber-300 flex items-center gap-1 shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {srv.rating.toFixed(1)}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{srv.address}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                  <span>{srv.openHours}</span>
                  {srv.phone && (
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Phone className="w-3 h-3 text-[#22E58B]" /> {srv.phone}
                    </span>
                  )}
                  <span className="text-slate-500">
                    {srv.source === 'google_places' ? 'Google Places' : 'Sample directory'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-slate-400 pt-1">
                  {srv.amenities.join(' · ')}
                </div>
              </article>
            ))
          )}
        </div>

        <div className="xl:col-span-7">
          <ParklyMap
            listings={listings.filter((l) => l.approvalStatus === 'approved' && (city === 'all' || l.city === city))}
            services={mergedServices}
            onBookParking={(l) => navigate('booking', { parkingId: l.id })}
            heightClass="h-[580px]"
          />
        </div>
      </div>
    </div>
  );
}

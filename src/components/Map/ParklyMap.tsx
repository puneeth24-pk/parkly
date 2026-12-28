import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Bike, Bus, Car, LocateFixed, Navigation, Search, Truck } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VEHICLE_TYPE_META } from '../../data/seedData';
import {
  formatCurrency,
  formatDistance,
  formatDurationMillis,
  getGoogleMapsApiKey,
  haversineKm,
  isQuotaOrAuthError,
  SOUTH_INDIA_CORRIDOR_CENTER,
} from '../../services/googleMaps';
import type { HighwayServiceItem, ParkingListing, VehicleType } from '../../types';

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

interface ParklyMapProps {
  listings: ParkingListing[];
  services?: HighwayServiceItem[];
  selectedParkingId?: string | null;
  onSelectParking?: (listing: ParkingListing) => void;
  onBookParking?: (listing: ParkingListing) => void;
  routeOrigin?: { lat: number; lng: number } | null;
  routeDestination?: { lat: number; lng: number } | null;
  onRouteSummary?: (summary: RouteSummary | null) => void;
  userLocation?: { lat: number; lng: number } | null;
  onUserLocation?: (loc: { lat: number; lng: number }) => void;
  onMapClickCoords?: (coords: { lat: number; lng: number }) => void;
  pickedCoords?: { lat: number; lng: number } | null;
  heightClass?: string;
  showSearch?: boolean;
  onQuotaIssue?: () => void;
}

function markerColorForListing(listing: ParkingListing): string {
  if (listing.availableSpaces === 0 || listing.temporaryUnavailable) return '#EF4444';
  if (listing.vehicleTypes.includes('truck')) return VEHICLE_TYPE_META.truck.color;
  if (listing.vehicleTypes.includes('bus')) return VEHICLE_TYPE_META.bus.color;
  if (listing.vehicleTypes.includes('car')) return VEHICLE_TYPE_META.car.color;
  return VEHICLE_TYPE_META.bike.color;
}

function VehicleIcon({ type, className = 'w-3.5 h-3.5' }: { type: VehicleType; className?: string }) {
  if (type === 'truck' || type === 'commercial') return <Truck className={className} />;
  if (type === 'bus') return <Bus className={className} />;
  if (type === 'bike') return <Bike className={className} />;
  return <Car className={className} />;
}

/**
 * Computes and draws routes via the modern Routes library (Route.computeRoutes).
 * Zero legacy DirectionsService usage.
 */
function ModernRouteDisplay({
  origin,
  destination,
  onRouteSummary,
  onQuotaIssue,
}: {
  origin: { lat: number; lng: number } | null;
  destination: { lat: number; lng: number } | null;
  onRouteSummary?: (summary: RouteSummary | null) => void;
  onQuotaIssue?: () => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ReturnType<typeof google.maps.routes.Route.computeRoutes> } | null>(null);
  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onRouteSummaryRef = useRef(onRouteSummary);
  const onQuotaIssueRef = useRef(onQuotaIssue);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onRouteSummaryRef.current = onRouteSummary;
    onQuotaIssueRef.current = onQuotaIssue;
  });

  const originKey = origin ? `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}` : '';
  const destinationKey = destination ? `${destination.lat.toFixed(4)},${destination.lng.toFixed(4)}` : '';

  useEffect(() => {
    if (!originKey || !destinationKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onRouteSummaryRef.current?.(null);
      return;
    }

    if (!routesLib || !map) return;

    const requestKey = `${originKey}->${destinationKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      const req: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current!,
        destination: destinationRef.current!,
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };
      activePromise = routesLib.Route.computeRoutes(req);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        const primary = routes?.[0];
        if (!primary) {
          onRouteSummaryRef.current?.(null);
          return;
        }
        const created = primary.createPolylines();
        created.forEach((pl: google.maps.Polyline) => {
          pl.setOptions({ strokeColor: '#22E58B', strokeWeight: 5, strokeOpacity: 0.92 });
          pl.setMap(map);
        });
        polylinesRef.current = created;
        if (primary.viewport) {
          map.fitBounds(primary.viewport, 60);
        }
        onRouteSummaryRef.current?.({
          distanceMeters: primary.distanceMeters ?? 0,
          durationMillis: primary.durationMillis ?? 0,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        if (isQuotaOrAuthError(err)) {
          onQuotaIssueRef.current?.();
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        // Fallback distance/ETA approximation when Routes API rejects
        if (originRef.current && destinationRef.current) {
          const km = haversineKm(originRef.current, destinationRef.current) * 1.24;
          onRouteSummaryRef.current?.({
            distanceMeters: Math.round(km * 1000),
            durationMillis: Math.round((km / 52) * 3600000),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

/**
 * Modern Places (New) autocomplete input inside the map overlay.
 */
function MapAutocompleteSearch({
  onPlacePicked,
  onQuotaIssue,
}: {
  onPlacePicked: (loc: { lat: number; lng: number; name: string }) => void;
  onQuotaIssue?: () => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!placesLib || trimmed.length < 3) {
      setSuggestions([]);
      return;
    }
    if (lastKeyRef.current === trimmed) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastKeyRef.current = trimmed;
      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }
      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ['in'],
      })
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res.suggestions.slice(0, 5));
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          if (isQuotaOrAuthError(err)) {
            onQuotaIssue?.();
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setSuggestions([]);
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, query, onQuotaIssue]);

  const handleSelect = async (s: google.maps.places.AutocompleteSuggestion) => {
    const pred = s.placePrediction;
    if (!pred) return;
    try {
      const place = pred.toPlace();
      await place.fetchFields({ fields: ['location', 'displayName'] });
      if (place.location) {
        const loc = { lat: place.location.lat(), lng: place.location.lng() };
        map?.panTo(loc);
        map?.setZoom(12);
        onPlacePicked({ lat: loc.lat, lng: loc.lng, name: pred.text.text });
      }
      setQuery(pred.text.text);
      setSuggestions([]);
      sessionTokenRef.current = null;
      lastKeyRef.current = null;
    } catch {
      setSuggestions([]);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (suggestions[0]) void handleSelect(suggestions[0]);
  };

  return (
    <div className="relative w-full max-w-xs">
      <form onSubmit={handleSubmit} className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search city or highway..."
          className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#09101F]/95 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:border-[#22E58B]"
        />
      </form>
      {suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 mt-1 rounded-lg bg-[#0B1120] border border-white/15 shadow-2xl overflow-hidden z-30">
          {suggestions.map((s) => {
            const pred = s.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onClick={() => void handleSelect(s)}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-white/10 truncate"
                >
                  {pred.text.text}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Interactive SVG Fallback Map when Maps JS API key is missing, blocked, or quota-exceeded.
 */
function FallbackCorridorMap({
  listings,
  services = [],
  selectedParkingId,
  onSelectParking,
  onBookParking,
  userLocation,
  onMapClickCoords,
  pickedCoords,
  heightClass,
  routeOrigin,
  routeDestination,
  noticeText,
}: {
  listings: ParkingListing[];
  services?: HighwayServiceItem[];
  selectedParkingId?: string | null;
  onSelectParking?: (l: ParkingListing) => void;
  onBookParking?: (l: ParkingListing) => void;
  userLocation?: { lat: number; lng: number } | null;
  onMapClickCoords?: (coords: { lat: number; lng: number }) => void;
  pickedCoords?: { lat: number; lng: number } | null;
  heightClass: string;
  routeOrigin?: { lat: number; lng: number } | null;
  routeDestination?: { lat: number; lng: number } | null;
  noticeText?: string;
}) {
  const [hovered, setHovered] = useState<ParkingListing | null>(
    listings.find((l) => l.id === selectedParkingId) ?? null
  );

  // Geographic projection box covering Bengaluru, Tirupati, Chennai, Hyderabad
  const bounds = { minLat: 12.6, maxLat: 17.85, minLng: 77.0, maxLng: 80.55 };
  const project = (lat: number, lng: number) => ({
    x: ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 100,
    y: (1 - (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * 100,
  });

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onMapClickCoords) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const lng = bounds.minLng + px * (bounds.maxLng - bounds.minLng);
    const lat = bounds.maxLat - py * (bounds.maxLat - bounds.minLat);
    onMapClickCoords({ lat: Number(lat.toFixed(4)), lng: Number(lng.toFixed(4)) });
  };

  const blr = project(13.08, 77.59);
  const hyd = project(17.38, 78.48);
  const tpt = project(13.63, 79.42);
  const chn = project(13.08, 80.27);

  const routeA = routeOrigin ? project(routeOrigin.lat, routeOrigin.lng) : null;
  const routeB = routeDestination ? project(routeDestination.lat, routeDestination.lng) : null;

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-white/10 bg-[#080E1B]`}>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        onClick={handleSvgClick}
        className={`w-full h-full ${onMapClickCoords ? 'cursor-crosshair' : ''}`}
      >
        <defs>
          <pattern id="parklyGrid" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M 8 0 L 0 0 0 8" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="0.2" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill="url(#parklyGrid)" />

        {/* Highway corridors */}
        <path
          d={`M ${blr.x} ${blr.y} Q ${(blr.x + hyd.x) / 2 - 4} ${(blr.y + hyd.y) / 2} ${hyd.x} ${hyd.y}`}
          fill="none"
          stroke="rgba(148,163,184,0.32)"
          strokeWidth="0.9"
          strokeDasharray="1.8 1.2"
        />
        <path
          d={`M ${blr.x} ${blr.y} L ${tpt.x} ${tpt.y} L ${chn.x} ${chn.y}`}
          fill="none"
          stroke="rgba(148,163,184,0.32)"
          strokeWidth="0.9"
          strokeDasharray="1.8 1.2"
        />
        <path
          d={`M ${hyd.x} ${hyd.y} Q ${(hyd.x + chn.x) / 2 + 6} ${(hyd.y + chn.y) / 2} ${chn.x} ${chn.y}`}
          fill="none"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="0.6"
        />

        {/* Calculated route line */}
        {routeA && routeB && (
          <line
            x1={routeA.x}
            y1={routeA.y}
            x2={routeB.x}
            y2={routeB.y}
            stroke="#22E58B"
            strokeWidth="1.2"
          />
        )}
      </svg>

      {/* City labels */}
      {[
        { name: 'Hyderabad · ORR/NH-65', pt: hyd },
        { name: 'Bengaluru · NH-44/48', pt: blr },
        { name: 'Tirupati · NH-71', pt: tpt },
        { name: 'Chennai · NH-48/16', pt: chn },
      ].map((c) => (
        <div
          key={c.name}
          className="absolute -translate-x-1/2 translate-y-2 text-[10px] font-mono text-slate-400 pointer-events-none whitespace-nowrap"
          style={{ left: `${c.pt.x}%`, top: `${c.pt.y}%` }}
        >
          {c.name}
        </div>
      ))}

      {/* Service dots */}
      {services.map((s) => {
        const pt = project(s.coordinates.lat, s.coordinates.lng);
        return (
          <div
            key={s.id}
            title={s.name}
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400/80 border border-[#070B14]"
            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
          />
        );
      })}

      {/* Listing pins */}
      {listings.map((l) => {
        const pt = project(l.coordinates.lat, l.coordinates.lng);
        const color = markerColorForListing(l);
        const isSel = selectedParkingId === l.id || hovered?.id === l.id;
        return (
          <button
            key={l.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setHovered(l);
              onSelectParking?.(l);
            }}
            style={{ left: `${pt.x}%`, top: `${pt.y}%`, borderColor: color }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-full bg-[#09101F] border-2 text-[10px] font-mono font-semibold text-white flex items-center gap-1 transition-transform ${
              isSel ? 'scale-115 z-20' : 'hover:scale-110 z-10'
            }`}
          >
            <span style={{ color }}>
              <VehicleIcon type={l.vehicleTypes[0] || 'car'} className="w-3 h-3" />
            </span>
            {l.availableSpaces}
          </button>
        );
      })}

      {/* User or picked location */}
      {(pickedCoords || userLocation) && (() => {
        const pt = project((pickedCoords ?? userLocation)!.lat, (pickedCoords ?? userLocation)!.lng);
        return (
          <div
            className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#22E58B] border-2 border-white z-20"
            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
          />
        );
      })()}

      {/* Top banner note */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <span className="px-2.5 py-1 rounded-lg bg-[#09101F]/92 border border-white/10 text-[11px] text-slate-300">
          {noticeText || 'Interactive Corridor Map (Demo Mode)'}
        </span>
      </div>

      {/* Selected Info card */}
      {hovered && (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 rounded-xl bg-[#0B1222]/96 border border-white/15 p-3.5 shadow-2xl z-30">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] text-[#22E58B] font-medium">
                {hovered.city} · {hovered.highway}
              </p>
              <p className="text-sm font-semibold text-white">{hovered.name}</p>
            </div>
            <button
              type="button"
              onClick={() => setHovered(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs font-mono tabular-nums text-slate-300">
            <span>{hovered.availableSpaces}/{hovered.totalCapacity} open</span>
            <span className="text-white font-semibold">{formatCurrency(hovered.pricing.hourly)}/hr</span>
          </div>
          {onBookParking && (
            <button
              type="button"
              onClick={() => onBookParking(hovered)}
              className="mt-2.5 w-full py-1.5 rounded-lg bg-[#22E58B] text-[#05130C] text-xs font-semibold hover:bg-[#18C978]"
            >
              Book Bay
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function ParklyMap({
  listings,
  services = [],
  selectedParkingId,
  onSelectParking,
  onBookParking,
  routeOrigin = null,
  routeDestination = null,
  onRouteSummary,
  userLocation = null,
  onUserLocation,
  onMapClickCoords,
  pickedCoords = null,
  heightClass = 'h-[520px]',
  showSearch = true,
  onQuotaIssue,
}: ParklyMapProps) {
  const apiKey = getGoogleMapsApiKey();
  const [mapMode, setMapMode] = useState<'google' | 'fallback'>(apiKey ? 'google' : 'fallback');
  const [infoListingId, setInfoListingId] = useState<string | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    const onQuota = () => {
      setMapMode('fallback');
    };
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === (infoListingId ?? selectedParkingId)) ?? null,
    [listings, infoListingId, selectedParkingId]
  );

  const mapCenter = useMemo(() => {
    if (pickedCoords) return pickedCoords;
    const sel = listings.find((l) => l.id === selectedParkingId);
    if (sel) return sel.coordinates;
    if (listings.length === 1) return listings[0].coordinates;
    return SOUTH_INDIA_CORRIDOR_CENTER;
  }, [pickedCoords, listings, selectedParkingId]);

  const handleGeolocate = useCallback(() => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        onUserLocation?.(loc);
        setLocating(false);
      },
      () => {
        // Fallback to Bengaluru center if browser denies permission
        onUserLocation?.({ lat: 12.9716, lng: 77.5946 });
        setLocating(false);
      },
      { timeout: 6000 }
    );
  }, [onUserLocation]);

  const handleRouteResult = useCallback(
    (summary: RouteSummary | null) => {
      setRouteSummary(summary);
      onRouteSummary?.(summary);
    },
    [onRouteSummary]
  );

  if (mapMode === 'fallback' || !apiKey) {
    return (
      <div className="space-y-2">
        <FallbackCorridorMap
          listings={listings}
          services={services}
          selectedParkingId={selectedParkingId}
          onSelectParking={onSelectParking}
          onBookParking={onBookParking}
          userLocation={userLocation}
          onMapClickCoords={onMapClickCoords}
          pickedCoords={pickedCoords}
          heightClass={heightClass}
          routeOrigin={routeOrigin}
          routeDestination={routeDestination}
          noticeText={
            apiKey
              ? 'Corridor Schematic View (Google Maps temporarily unavailable)'
              : 'Interactive Corridor Schematic View (Demo Mode)'
          }
        />
        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleGeolocate}
              className="inline-flex items-center gap-1.5 text-[#22E58B] hover:underline"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              {locating ? 'Locating...' : 'Use my location'}
            </button>
            {routeOrigin && routeDestination && (
              <span className="font-mono tabular-nums text-slate-300">
                Est. distance: {formatDistance(haversineKm(routeOrigin, routeDestination) * 1.24)}
              </span>
            )}
          </div>
          {apiKey && (
            <button
              type="button"
              onClick={() => setMapMode('google')}
              className="text-slate-300 hover:text-white underline"
            >
              Retry live Google Map
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-white/10 bg-[#080E1B]`}>
      <APIProvider apiKey={apiKey} language="en" region="IN">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={mapCenter}
          defaultZoom={listings.length === 1 ? 12 : 7}
          gestureHandling="greedy"
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          className="w-full h-full"
          onClick={(ev) => {
            if (onMapClickCoords && ev.detail.latLng) {
              onMapClickCoords({
                lat: Number(ev.detail.latLng.lat.toFixed(5)),
                lng: Number(ev.detail.latLng.lng.toFixed(5)),
              });
            }
          }}
        >
          {/* Custom AdvancedMarker pins per parking listing */}
          {listings.map((listing) => {
            const color = markerColorForListing(listing);
            const active = selectedParkingId === listing.id || infoListingId === listing.id;
            return (
              <AdvancedMarker
                key={listing.id}
                position={listing.coordinates}
                onClick={() => {
                  setInfoListingId(listing.id);
                  onSelectParking?.(listing);
                }}
              >
                <div
                  style={{ borderColor: color }}
                  className={`px-2 py-1 rounded-full bg-[#09101F] border-2 text-white text-[11px] font-mono font-semibold flex items-center gap-1 shadow-lg cursor-pointer transition-transform ${
                    active ? 'scale-115' : 'hover:scale-110'
                  }`}
                >
                  <span style={{ color }}>
                    <VehicleIcon type={listing.vehicleTypes[0] || 'car'} className="w-3.5 h-3.5" />
                  </span>
                  <span>{listing.availableSpaces}</span>
                </div>
              </AdvancedMarker>
            );
          })}

          {/* Highway Service markers */}
          {services.map((srv) => (
            <AdvancedMarker key={srv.id} position={srv.coordinates} title={srv.name}>
              <div className="w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-[#070B14] shadow" />
            </AdvancedMarker>
          ))}

          {/* User location */}
          {userLocation && (
            <AdvancedMarker position={userLocation} title="Your location">
              <div className="w-4 h-4 rounded-full bg-[#22E58B] border-2 border-white shadow-lg" />
            </AdvancedMarker>
          )}

          {/* Picked location for listing wizard */}
          {pickedCoords && (
            <AdvancedMarker position={pickedCoords} title="Selected parking location">
              <div className="px-2 py-1 rounded-lg bg-[#22E58B] text-[#05130C] text-[10px] font-bold shadow-lg">
                Pin
              </div>
            </AdvancedMarker>
          )}

          {/* InfoWindow */}
          {infoListingId && selectedListing && (
            <InfoWindow
              position={selectedListing.coordinates}
              onCloseClick={() => setInfoListingId(null)}
            >
              <div className="text-slate-900 p-1 min-w-[200px]">
                <p className="text-[11px] font-semibold text-emerald-700">
                  {selectedListing.city} · {selectedListing.highway}
                </p>
                <p className="text-sm font-bold leading-snug mt-0.5">{selectedListing.name}</p>
                <p className="text-xs text-slate-600 mt-1">
                  {selectedListing.availableSpaces} open / {selectedListing.totalCapacity} bays ·{' '}
                  {formatCurrency(selectedListing.pricing.hourly)}/hr
                </p>
                {onBookParking && (
                  <button
                    type="button"
                    onClick={() => onBookParking(selectedListing)}
                    className="mt-2 w-full py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    Reserve Bay
                  </button>
                )}
              </div>
            </InfoWindow>
          )}

          {/* Routes API modern calculation */}
          <ModernRouteDisplay
            origin={routeOrigin}
            destination={routeDestination}
            onRouteSummary={handleRouteResult}
            onQuotaIssue={onQuotaIssue}
          />

          {/* Overlay Search & Controls */}
          {showSearch && (
            <div className="absolute top-3 left-3 right-14 flex flex-wrap items-center gap-2 z-20 pointer-events-auto">
              <MapAutocompleteSearch
                onPlacePicked={(picked) => {
                  onUserLocation?.({ lat: picked.lat, lng: picked.lng });
                }}
                onQuotaIssue={onQuotaIssue}
              />
              <button
                type="button"
                onClick={handleGeolocate}
                className="h-9 px-3 rounded-lg bg-[#09101F]/95 border border-white/15 text-xs text-slate-200 hover:border-[#22E58B] hover:text-[#22E58B] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {locating ? 'Locating...' : 'Near me'}
              </button>
            </div>
          )}

          {/* Route Summary pill */}
          {routeSummary && (
            <div className="absolute bottom-4 left-4 rounded-xl bg-[#09101F]/95 border border-[#22E58B]/40 px-4 py-2.5 text-xs text-white flex items-center gap-3 shadow-xl z-20">
              <Navigation className="w-4 h-4 text-[#22E58B]" />
              <span className="font-mono tabular-nums font-semibold">
                {(routeSummary.distanceMeters / 1000).toFixed(1)} km
              </span>
              <span className="text-slate-500">·</span>
              <span className="font-mono tabular-nums text-[#22E58B]">
                {formatDurationMillis(routeSummary.durationMillis)}
              </span>
            </div>
          )}
        </GoogleMap>
      </APIProvider>
    </div>
  );
}

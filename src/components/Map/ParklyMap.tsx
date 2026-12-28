import L from 'leaflet';
import { LocateFixed, Navigation, Search, X } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CITY_CENTERS,
  formatCurrency,
  formatDistance,
  formatDurationMillis,
  haversineKm,
  SOUTH_INDIA_CORRIDOR_CENTER,
} from '../../services/googleMaps';
import type { HighwayServiceCategory, HighwayServiceItem, ParkingListing } from '../../types';

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

interface ParklyMapProps {
  listings: ParkingListing[];
  services?: HighwayServiceItem[];
  selectedParkingId?: string | null;
  onSelectParking?: (listing: ParkingListing) => void;
  onViewDetails?: (listing: ParkingListing) => void;
  onBookParking?: (listing: ParkingListing) => void;
  routeOrigin?: { lat: number; lng: number } | null;
  routeDestination?: { lat: number; lng: number } | null;
  onRouteSummary?: (summary: RouteSummary | null) => void;
  userLocation?: { lat: number; lng: number } | null;
  onUserLocation?: (loc: { lat: number; lng: number }, label?: string) => void;
  onMapClickCoords?: (coords: { lat: number; lng: number }) => void;
  pickedCoords?: { lat: number; lng: number } | null;
  heightClass?: string;
  showSearch?: boolean;
  accentMode?: 'city' | 'highway';
  focusCenter?: { lat: number; lng: number; zoom?: number } | null;
  showLegend?: boolean;
  onQuotaIssue?: () => void;
}

const QUICK_PLACES: Array<{ label: string; lat: number; lng: number; zoom: number }> = [
  { label: 'Bengaluru', lat: 13.0827, lng: 77.5946, zoom: 11 },
  { label: 'Hyderabad', lat: 17.385, lng: 78.4867, zoom: 11 },
  { label: 'Tirupati', lat: 13.6288, lng: 79.4192, zoom: 12 },
  { label: 'Chennai', lat: 13.0827, lng: 80.2707, zoom: 11 },
  { label: 'Devanahalli · NH-44', lat: 13.21, lng: 77.71, zoom: 13 },
  { label: 'Shamshabad · ORR', lat: 17.24, lng: 78.43, zoom: 12 },
  { label: 'Sriperumbudur · NH-48', lat: 12.967, lng: 79.941, zoom: 12 },
  { label: 'Renigunta · NH-71', lat: 13.645, lng: 79.485, zoom: 12 },
  { label: 'Nelamangala · NH-48', lat: 13.097, lng: 77.396, zoom: 12 },
  { label: 'Electronic City', lat: 12.845, lng: 77.66, zoom: 12 },
];

const SERVICE_STYLE: Record<HighwayServiceCategory, { bg: string; tag: string; label: string }> = {
  hotel: { bg: '#db2777', tag: 'H', label: 'Hotel' },
  restroom: { bg: '#2563eb', tag: 'W', label: 'Washroom' },
  ev_charging: { bg: '#7c3aed', tag: 'EV', label: 'EV Charge' },
  food_court: { bg: '#ec4899', tag: 'F', label: 'Food Court' },
  restaurant: { bg: '#e11d48', tag: 'R', label: 'Restaurant' },
  petrol_station: { bg: '#4f46e5', tag: 'P', label: 'Fuel' },
  rest_area: { bg: '#0284c7', tag: 'S', label: 'Rest Area' },
  repair: { bg: '#6d28d9', tag: 'Fx', label: 'Repair' },
  emergency: { bg: '#dc2626', tag: '+', label: 'Emergency' },
  truck_parking: { bg: '#1d4ed8', tag: 'T', label: 'Truck Stop' },
};

interface SearchSuggestion {
  label: string;
  lat: number;
  lng: number;
  zoom?: number;
}

function buildListingPopup(
  listing: ParkingListing,
  distanceKm: number | undefined,
  callbacks: {
    onBook?: (l: ParkingListing) => void;
    onDetails?: (l: ParkingListing) => void;
    onRoute?: (l: ParkingListing) => void;
  }
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'w-[248px] bg-white text-slate-900 overflow-hidden';

  if (listing.images[0]) {
    const imgWrap = document.createElement('div');
    imgWrap.className = 'relative h-24 w-full bg-slate-100';
    const img = document.createElement('img');
    img.src = listing.images[0];
    img.alt = listing.name;
    img.className = 'w-full h-full object-cover';
    imgWrap.appendChild(img);
    const pill = document.createElement('span');
    pill.className =
      'absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/95 text-[10px] font-semibold text-purple-700 shadow-sm';
    pill.textContent = `${listing.city} · ${listing.highway}`;
    imgWrap.appendChild(pill);
    wrap.appendChild(imgWrap);
  }

  const body = document.createElement('div');
  body.className = 'p-3 space-y-2';

  const title = document.createElement('p');
  title.className = 'text-[13px] font-bold text-slate-900 leading-snug';
  title.textContent = listing.name;
  body.appendChild(title);

  const meta = document.createElement('div');
  meta.className = 'flex items-center justify-between text-[11px]';
  const open = document.createElement('span');
  open.className =
    listing.availableSpaces > 0
      ? 'font-semibold text-blue-600'
      : 'font-semibold text-rose-600';
  open.textContent = `${listing.availableSpaces}/${listing.totalCapacity} open`;
  const price = document.createElement('span');
  price.className = 'font-bold text-slate-900';
  price.textContent = `${formatCurrency(listing.pricing.hourly)}/hr`;
  meta.appendChild(open);
  meta.appendChild(price);
  body.appendChild(meta);

  const sub = document.createElement('p');
  sub.className = 'text-[11px] text-slate-500';
  const tags: string[] = [];
  if (distanceKm !== undefined) tags.push(`${formatDistance(distanceKm)} away`);
  if (listing.facilities.restrooms) tags.push('Washroom');
  if (listing.facilities.restaurants) tags.push('Food');
  if (listing.facilities.evCharging) tags.push('EV');
  if (listing.facilities.security) tags.push('Security');
  sub.textContent = tags.slice(0, 4).join(' · ') || listing.address;
  body.appendChild(sub);

  const btnRow = document.createElement('div');
  btnRow.className = 'flex items-center gap-1.5 pt-1';

  if (callbacks.onDetails) {
    const dBtn = document.createElement('button');
    dBtn.type = 'button';
    dBtn.textContent = 'Details';
    dBtn.className =
      'flex-1 py-1.5 px-2 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer';
    dBtn.addEventListener('click', () => callbacks.onDetails?.(listing));
    btnRow.appendChild(dBtn);
  }

  if (callbacks.onRoute) {
    const rBtn = document.createElement('button');
    rBtn.type = 'button';
    rBtn.textContent = 'Route';
    rBtn.className =
      'py-1.5 px-2.5 rounded-lg border border-purple-200 bg-purple-50 text-[11px] font-semibold text-purple-700 hover:bg-purple-100 cursor-pointer';
    rBtn.addEventListener('click', () => callbacks.onRoute?.(listing));
    btnRow.appendChild(rBtn);
  }

  if (callbacks.onBook && listing.availableSpaces > 0) {
    const bBtn = document.createElement('button');
    bBtn.type = 'button';
    bBtn.textContent = 'Book Slots';
    bBtn.className =
      'flex-1 py-1.5 px-2 rounded-lg bg-blue-600 text-[11px] font-semibold text-white hover:bg-blue-700 cursor-pointer';
    bBtn.addEventListener('click', () => callbacks.onBook?.(listing));
    btnRow.appendChild(bBtn);
  }

  body.appendChild(btnRow);
  wrap.appendChild(body);
  return wrap;
}

function buildServicePopup(srv: HighwayServiceItem): HTMLElement {
  const st = SERVICE_STYLE[srv.category] ?? { bg: '#64748b', tag: 'S', label: 'Service' };
  const wrap = document.createElement('div');
  wrap.className = 'w-[225px] bg-white p-3 space-y-1.5 text-slate-900';

  const badge = document.createElement('span');
  badge.className = 'inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold text-white';
  badge.style.background = st.bg;
  badge.textContent = `${st.label} · ${srv.highway}`;
  wrap.appendChild(badge);

  const title = document.createElement('p');
  title.className = 'text-[13px] font-bold leading-snug';
  title.textContent = srv.name;
  wrap.appendChild(title);

  const addr = document.createElement('p');
  addr.className = 'text-[11px] text-slate-500';
  addr.textContent = srv.address;
  wrap.appendChild(addr);

  const info = document.createElement('p');
  info.className = 'text-[11px] text-slate-700 font-medium';
  info.textContent = `${srv.openHours} · Rating ${srv.rating.toFixed(1)}/5`;
  wrap.appendChild(info);

  if (srv.amenities.length > 0) {
    const am = document.createElement('p');
    am.className = 'text-[10px] text-purple-700 pt-0.5';
    am.textContent = srv.amenities.join(' · ');
    wrap.appendChild(am);
  }

  if (srv.phone) {
    const ph = document.createElement('p');
    ph.className = 'text-[11px] font-semibold text-blue-700';
    ph.textContent = `Tel: ${srv.phone}`;
    wrap.appendChild(ph);
  }

  return wrap;
}

export function ParklyMap({
  listings,
  services = [],
  selectedParkingId,
  onSelectParking,
  onViewDetails,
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
  accentMode = 'city',
  focusCenter = null,
  showLegend = true,
}: ParklyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const listingLayerRef = useRef<L.LayerGroup | null>(null);
  const serviceLayerRef = useRef<L.LayerGroup | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);
  const callbacksRef = useRef({
    onSelectParking,
    onViewDetails,
    onBookParking,
    onMapClickCoords,
    onRouteSummary,
  });

  useEffect(() => {
    callbacksRef.current = {
      onSelectParking,
      onViewDetails,
      onBookParking,
      onMapClickCoords,
      onRouteSummary,
    };
  });

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [internalOrigin, setInternalOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [internalDest, setInternalDest] = useState<{ lat: number; lng: number } | null>(null);

  const effectiveOrigin = routeOrigin ?? internalOrigin ?? userLocation;
  const effectiveDest = routeDestination ?? internalDest;

  const routeSummary = useMemo<RouteSummary | null>(() => {
    if (!effectiveOrigin || !effectiveDest) return null;
    const km = haversineKm(effectiveOrigin, effectiveDest) * 1.22;
    return {
      distanceMeters: Math.round(km * 1000),
      durationMillis: Math.round((km / 48) * 3600000),
    };
  }, [effectiveOrigin, effectiveDest]);

  useEffect(() => {
    callbacksRef.current.onRouteSummary?.(routeSummary);
  }, [routeSummary]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = pickedCoords
      ? [pickedCoords.lat, pickedCoords.lng]
      : focusCenter
      ? [focusCenter.lat, focusCenter.lng]
      : [SOUTH_INDIA_CORRIDOR_CENTER.lat, SOUTH_INDIA_CORRIDOR_CENTER.lng];

    const map = L.map(containerRef.current, {
      center: initialCenter as L.LatLngExpression,
      zoom: pickedCoords ? 12 : focusCenter?.zoom ?? 7,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Crisp, free street map tiles (no API key required)
    const osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });
    const esriStreetLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19,
      }
    );
    const esriImageryLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19,
      }
    );

    esriStreetLayer.addTo(map);
    L.control
      .layers(
        {
          'Street Map': esriStreetLayer,
          'OpenStreetMap': osmLayer,
          'Satellite': esriImageryLayer,
        },
        undefined,
        { position: 'bottomleft', collapsed: true }
      )
      .addTo(map);

    listingLayerRef.current = L.layerGroup().addTo(map);
    serviceLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    overlayLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (callbacksRef.current.onMapClickCoords) {
        callbacksRef.current.onMapClickCoords({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      pickerMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep map size fresh on layout changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t = window.setTimeout(() => map.invalidateSize(), 150);
    return () => window.clearTimeout(t);
  }, [heightClass]);

  // Smooth flyTo when focusCenter changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCenter) return;
    map.flyTo([focusCenter.lat, focusCenter.lng], focusCenter.zoom ?? 12, { duration: 0.7 });
  }, [focusCenter?.lat, focusCenter?.lng, focusCenter?.zoom]);

  // Render parking markers
  useEffect(() => {
    const layer = listingLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    listings.forEach((listing) => {
      const isSelected = selectedParkingId === listing.id;
      const isFull = listing.availableSpaces <= 0 || listing.temporaryUnavailable;
      const cls = isSelected
        ? 'parkly-pin parkly-pin-active'
        : isFull
        ? 'parkly-pin parkly-pin-full'
        : accentMode === 'highway'
        ? 'parkly-pin parkly-pin-highway'
        : 'parkly-pin';

      const icon = L.divIcon({
        className: '',
        html: `<div class="${cls}" style="width:max-content"><span>${formatCurrency(listing.pricing.hourly)}</span><span style="opacity:.6">·</span><span>${isFull ? 'Full' : listing.availableSpaces}</span></div>`,
        iconSize: [0, 0],
        iconAnchor: [38, 16],
      });

      const marker = L.marker([listing.coordinates.lat, listing.coordinates.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : 100,
      });

      const distKm = effectiveOrigin ? haversineKm(effectiveOrigin, listing.coordinates) : undefined;
      marker.bindPopup(
        buildListingPopup(listing, distKm, {
          onBook: callbacksRef.current.onBookParking,
          onDetails: callbacksRef.current.onViewDetails,
          onRoute: (l) => {
            if (!effectiveOrigin) setInternalOrigin(CITY_CENTERS[l.city] ?? CITY_CENTERS.Bengaluru);
            setInternalDest(l.coordinates);
          },
        }),
        { offset: [0, -10] }
      );

      marker.on('click', () => {
        callbacksRef.current.onSelectParking?.(listing);
      });

      marker.addTo(layer);
    });

    // Fit bounds automatically when we have multiple pins and no explicit focus/picker
    if (listings.length > 0 && !pickedCoords && !focusCenter && !selectedParkingId) {
      const pts: L.LatLngExpression[] = listings.map((l) => [l.coordinates.lat, l.coordinates.lng]);
      services.slice(0, 12).forEach((s) => pts.push([s.coordinates.lat, s.coordinates.lng]));
      if (pts.length === 1) {
        map.setView(pts[0], 13);
      } else {
        map.fitBounds(L.latLngBounds(pts), {
          paddingTopLeft: [36, 78],
          paddingBottomRight: [36, 36],
          maxZoom: 13,
        });
      }
    }
  }, [listings, selectedParkingId, accentMode, effectiveOrigin, services, pickedCoords, focusCenter]);

  // Render highway service markers (hotels, washrooms, EV, fuel, etc.)
  useEffect(() => {
    const layer = serviceLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    services.forEach((srv) => {
      const st = SERVICE_STYLE[srv.category] ?? { bg: '#64748b', tag: 'S', label: 'Service' };
      const icon = L.divIcon({
        className: '',
        html: `<div class="parkly-pin-service" style="background:${st.bg}" title="${srv.name}">${st.tag}</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      L.marker([srv.coordinates.lat, srv.coordinates.lng], { icon, zIndexOffset: 50 })
        .bindPopup(buildServicePopup(srv), { offset: [0, -8] })
        .addTo(layer);
    });
  }, [services]);

  // Render user location dot
  useEffect(() => {
    const layer = overlayLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (userLocation) {
      const icon = L.divIcon({
        className: '',
        html: `<div class="parkly-pin-user" title="Your location"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      L.marker([userLocation.lat, userLocation.lng], { icon, zIndexOffset: 800 })
        .bindTooltip('Your location', { direction: 'top', offset: [0, -10] })
        .addTo(layer);
    }
  }, [userLocation]);

  // Render draggable owner pin-drop marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!pickedCoords) {
      if (pickerMarkerRef.current) {
        pickerMarkerRef.current.remove();
        pickerMarkerRef.current = null;
      }
      return;
    }

    const icon = L.divIcon({
      className: '',
      html: `<div class="parkly-pin-picker" style="display:inline-flex;width:max-content;background:linear-gradient(135deg,#db2777 0%,#7c3aed 100%);color:#fff;padding:5px 12px;border-radius:9999px;border:2px solid #fff;font-size:11px;font-weight:700;white-space:nowrap;">Selected Spot</div>`,
      iconSize: [0, 0],
      iconAnchor: [52, 16],
    });

    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.setLatLng([pickedCoords.lat, pickedCoords.lng]);
    } else {
      const marker = L.marker([pickedCoords.lat, pickedCoords.lng], {
        icon,
        draggable: Boolean(onMapClickCoords),
        zIndexOffset: 1200,
      }).addTo(map);
      marker.on('dragend', () => {
        const ll = marker.getLatLng();
        callbacksRef.current.onMapClickCoords?.({
          lat: Number(ll.lat.toFixed(5)),
          lng: Number(ll.lng.toFixed(5)),
        });
      });
      pickerMarkerRef.current = marker;
    }
  }, [pickedCoords, onMapClickCoords]);

  // Render route polyline between origin and destination
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (!effectiveOrigin || !effectiveDest) return;
    const dist = haversineKm(effectiveOrigin, effectiveDest);
    if (dist < 0.05) return;

    // Slight smooth curve midpoint for clean visual route
    const midLat = (effectiveOrigin.lat + effectiveDest.lat) / 2;
    const midLng = (effectiveOrigin.lng + effectiveDest.lng) / 2;
    const offset = Math.min(0.18, dist * 0.0012);
    const pts: L.LatLngExpression[] = [
      [effectiveOrigin.lat, effectiveOrigin.lng],
      [midLat + offset * 0.4, midLng + offset * 0.25],
      [effectiveDest.lat, effectiveDest.lng],
    ];

    // Subtle soft glow under-line
    L.polyline(pts, {
      color: '#a855f7',
      weight: 9,
      opacity: 0.18,
      lineCap: 'round',
    }).addTo(layer);

    L.polyline(pts, {
      color: '#2563eb',
      weight: 4,
      opacity: 0.92,
      dashArray: '8 6',
      lineCap: 'round',
    }).addTo(layer);

    if (routeOrigin && routeDestination) {
      map.fitBounds(L.latLngBounds([effectiveOrigin, effectiveDest]), {
        padding: [64, 64],
        maxZoom: 13,
      });
    }
  }, [effectiveOrigin, effectiveDest, routeOrigin, routeDestination]);

  // Search suggestions: instant local presets + OpenStreetMap Nominatim live lookup
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const lower = q.toLowerCase();
    const localHits: SearchSuggestion[] = QUICK_PLACES.filter((p) =>
      p.label.toLowerCase().includes(lower)
    ).slice(0, 4);

    // Also match listing names directly
    listings
      .filter((l) => `${l.name} ${l.city} ${l.highway}`.toLowerCase().includes(lower))
      .slice(0, 3)
      .forEach((l) => {
        if (!localHits.some((h) => h.label === l.name)) {
          localHits.push({
            label: `${l.name} (${l.city})`,
            lat: l.coordinates.lat,
            lng: l.coordinates.lng,
            zoom: 14,
          });
        }
      });

    setSuggestions(localHits);

    if (q.length < 3) return;
    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=4&q=${encodeURIComponent(q)}`,
        { headers: { Accept: 'application/json' } }
      )
        .then((r) => (r.ok ? r.json() : []))
        .then((rows: Array<{ display_name: string; lat: string; lon: string }>) => {
          if (cancelled || !Array.isArray(rows)) return;
          const remote: SearchSuggestion[] = rows.map((row) => ({
            label: row.display_name.split(',').slice(0, 3).join(','),
            lat: Number(row.lat),
            lng: Number(row.lon),
            zoom: 13,
          }));
          setSuggestions((prev) => {
            const seen = new Set(prev.map((x) => x.label.toLowerCase()));
            return [...prev, ...remote.filter((x) => !seen.has(x.label.toLowerCase()))].slice(0, 6);
          });
        })
        .catch(() => {
          // Keep instant local matches on offline/rate limit
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, listings]);

  const selectSuggestion = (s: SearchSuggestion) => {
    setQuery(s.label);
    setSuggestions([]);
    const loc = { lat: s.lat, lng: s.lng };
    mapRef.current?.flyTo([loc.lat, loc.lng], s.zoom ?? 13, { duration: 0.7 });
    onUserLocation?.(loc, s.label);
    if (onMapClickCoords) {
      onMapClickCoords({ lat: Number(s.lat.toFixed(5)), lng: Number(s.lng.toFixed(5)) });
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (suggestions[0]) selectSuggestion(suggestions[0]);
  };

  const handleGeolocate = useCallback(() => {
    if (!navigator.geolocation) {
      const fb = { lat: 12.9716, lng: 77.5946 };
      mapRef.current?.flyTo([fb.lat, fb.lng], 12);
      onUserLocation?.(fb, 'Bengaluru Center');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        mapRef.current?.flyTo([loc.lat, loc.lng], 13, { duration: 0.7 });
        onUserLocation?.(loc, 'Your location');
        setLocating(false);
      },
      () => {
        const fb = { lat: 12.9716, lng: 77.5946 };
        mapRef.current?.flyTo([fb.lat, fb.lng], 12, { duration: 0.7 });
        onUserLocation?.(fb, 'Bengaluru Center');
        setLocating(false);
      },
      { timeout: 6000 }
    );
  }, [onUserLocation]);

  return (
    <div className="space-y-2">
      <div
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 bg-[#EEF2FF] shadow-sm`}
      >
        <div ref={containerRef} className="w-full h-full" />

        {/* Floating search bar & near me button */}
        {showSearch && (
          <div className="absolute top-3 left-3 right-3 z-[400] flex flex-wrap items-start gap-2 pointer-events-none">
            <div className="relative w-full sm:w-72 pointer-events-auto">
              <form onSubmit={handleSubmit} className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search area, city, or highway..."
                  className="w-full h-10 pl-9 pr-8 rounded-xl bg-white/95 backdrop-blur border border-slate-200 shadow-md text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery('');
                      setSuggestions([]);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>
              {(suggestions.length > 0 || searching) && (
                <ul className="mt-1.5 rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden max-h-56 overflow-y-auto">
                  {suggestions.map((s) => (
                    <li key={s.label}>
                      <button
                        type="button"
                        onClick={() => selectSuggestion(s)}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700 border-b border-slate-100 last:border-b-0 truncate"
                      >
                        {s.label}
                      </button>
                    </li>
                  ))}
                  {searching && (
                    <li className="px-3 py-2 text-[11px] text-slate-400">Searching places...</li>
                  )}
                </ul>
              )}
            </div>

            <button
              type="button"
              onClick={handleGeolocate}
              className="pointer-events-auto h-10 px-3.5 rounded-xl bg-white/95 backdrop-blur border border-slate-200 shadow-md text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LocateFixed className="w-3.5 h-3.5 text-blue-600" />
              {locating ? 'Locating...' : 'Near me'}
            </button>
          </div>
        )}

        {/* Active route pill */}
        {routeSummary && effectiveDest && (
          <div className="absolute bottom-3 left-3 z-[400] rounded-xl bg-white/95 backdrop-blur border border-blue-200 px-3.5 py-2 shadow-lg flex items-center gap-2.5 text-xs">
            <Navigation className="w-3.5 h-3.5 text-blue-600" />
            <span className="font-bold text-slate-900 tabular-nums">
              {(routeSummary.distanceMeters / 1000).toFixed(1)} km
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-semibold text-purple-700 tabular-nums">
              {formatDurationMillis(routeSummary.durationMillis)} drive
            </span>
            {internalDest && (
              <button
                type="button"
                onClick={() => setInternalDest(null)}
                className="text-slate-400 hover:text-slate-700 ml-1"
                aria-label="Clear route"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Owner picker helper badge */}
        {onMapClickCoords && (
          <div className="absolute top-3 right-3 z-[400] pointer-events-none hidden sm:block">
            <span className="px-3 py-1.5 rounded-xl bg-white/95 border border-pink-200 shadow text-[11px] font-medium text-pink-700">
              Click map or drag pin to set location
            </span>
          </div>
        )}
      </div>

      {/* Clean legend */}
      {showLegend && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-white border-2 border-blue-600" />
              City Parking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-white border-2 border-purple-600" />
              Highway Hub
            </span>
            {services.length > 0 && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#db2777]" />
                  Hotels
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]" />
                  Washrooms
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#7c3aed]" />
                  EV Charge
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ec4899]" />
                  Food &amp; Dining
                </span>
              </>
            )}
          </div>
          <span>Click any pin for details, routes &amp; slot booking</span>
        </div>
      )}
    </div>
  );
}

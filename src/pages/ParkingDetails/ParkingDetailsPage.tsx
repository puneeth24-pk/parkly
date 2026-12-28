import { ArrowLeft, Clock, Mail, MapPin, Navigation, Phone, Star } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { useParkly } from '../../context/ParklyContext';
import { INITIAL_HIGHWAY_SERVICES, VEHICLE_TYPE_META } from '../../data/seedData';
import { CITY_CENTERS, formatCurrency, formatDurationMillis } from '../../services/googleMaps';

export function ParkingDetailsPage() {
  const { listings, selectedParkingId, navigate, addReview } = useParkly();
  const listing = listings.find((l) => l.id === selectedParkingId) ?? listings[0];

  const [originCity, setOriginCity] = useState<string>(listing?.city ?? 'Bengaluru');
  const [routeSummary, setRouteSummary] = useState<{
    distanceMeters: number;
    durationMillis: number;
  } | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  if (!listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-slate-900 font-semibold">Parking location not found.</p>
        <button
          type="button"
          onClick={() => navigate('cities')}
          className="px-4 py-2 rounded-full bg-blue-600 text-white text-sm font-semibold"
        >
          Back to Cities
        </button>
      </div>
    );
  }

  const originCoords = CITY_CENTERS[originCity] ?? CITY_CENTERS.Bengaluru;
  const nearbyServices = INITIAL_HIGHWAY_SERVICES.filter((s) => s.city === listing.city);

  const facilityItems = [
    { label: 'Washrooms & showers', active: listing.facilities.restrooms },
    { label: 'Hotel / food court nearby', active: listing.facilities.restaurants },
    { label: 'EV charging stations', active: listing.facilities.evCharging },
    { label: '24/7 security guard', active: listing.facilities.security },
    { label: 'CCTV monitoring', active: listing.facilities.cctv },
    { label: 'Night lighting', active: listing.facilities.lighting },
    { label: 'Drinking water', active: listing.facilities.water },
    { label: 'Emergency help', active: listing.facilities.emergencyAssistance },
  ];

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    addReview(listing.id, reviewRating, reviewComment.trim());
    setReviewComment('');
    setReviewRating(5);
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <button
        type="button"
        onClick={() => navigate('cities')}
        className="text-sm font-medium text-slate-500 hover:text-blue-600 inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to parking list
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-7">
          {/* Hero photo */}
          <div className="space-y-3">
            <div className="relative h-72 sm:h-96 rounded-3xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
              <img
                src={listing.images[activeImage] ?? listing.images[0]}
                alt={listing.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/10 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/95 text-purple-700 text-xs font-semibold">
                    {listing.city} · {listing.highway}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold mt-1.5">{listing.name}</h1>
                  <p className="text-xs text-white/90 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {listing.address}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-sm font-bold bg-white text-slate-900 px-3 py-1.5 rounded-full shadow">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                  {listing.rating.toFixed(1)}
                  <span className="text-slate-400 font-normal text-xs">({listing.reviewCount})</span>
                </div>
              </div>
            </div>

            {listing.images.length > 1 && (
              <div className="flex items-center gap-2">
                {listing.images.map((img, i) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`h-16 w-24 rounded-xl overflow-hidden border-2 ${
                      activeImage === i ? 'border-blue-600' : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">About this place</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{listing.description}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500 pt-1">
              <span>Size: {listing.dimensions}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-blue-600" /> {listing.operatingHours}
              </span>
              <span className="font-mono">
                GPS: {listing.coordinates.lat.toFixed(4)}, {listing.coordinates.lng.toFixed(4)}
              </span>
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Slots by vehicle type</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(['car', 'bike', 'truck', 'bus', 'commercial'] as const).map((vt) => {
                const cap = listing.capacityByType[vt] ?? 0;
                return (
                  <div
                    key={vt}
                    className={`rounded-xl border p-3.5 ${
                      cap > 0
                        ? 'border-blue-100 bg-blue-50/40'
                        : 'border-slate-100 bg-slate-50 opacity-50'
                    }`}
                  >
                    <div className="text-xs text-slate-500">{VEHICLE_TYPE_META[vt].shortLabel}</div>
                    <div className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">{cap}</div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Amenities &amp; safety</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {facilityItems.map((item) => (
                <div
                  key={item.label}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm ${
                    item.active
                      ? 'border-purple-200 bg-purple-50/50 text-slate-900 font-medium'
                      : 'border-slate-100 bg-slate-50 text-slate-400'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className={`text-xs font-semibold ${item.active ? 'text-purple-700' : 'text-slate-400'}`}>
                    {item.active ? 'Yes' : 'No'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">Map, nearby stops &amp; route</h2>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">From:</span>
                <select
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-slate-800 font-medium"
                >
                  {Object.keys(CITY_CENTERS).map((c) => (
                    <option key={c} value={c}>{c} Center</option>
                  ))}
                </select>
              </div>
            </div>

            <ParklyMap
              listings={[listing]}
              services={nearbyServices}
              selectedParkingId={listing.id}
              routeOrigin={originCoords}
              routeDestination={listing.coordinates}
              onRouteSummary={setRouteSummary}
              heightClass="h-[380px]"
              showSearch={false}
            />

            {routeSummary && (
              <div className="flex items-center gap-3 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5 text-blue-700">
                  <Navigation className="w-3.5 h-3.5" />
                  {(routeSummary.distanceMeters / 1000).toFixed(1)} km from {originCity}
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-purple-700">
                  Est. drive time: {formatDurationMillis(routeSummary.durationMillis)}
                </span>
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Reviews</h2>
            <form onSubmit={handleReviewSubmit} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">Write a review</span>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="h-8 px-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                >
                  <option value={5}>5 Stars</option>
                  <option value={4}>4 Stars</option>
                  <option value={3}>3 Stars</option>
                  <option value={2}>2 Stars</option>
                  <option value={1}>1 Star</option>
                </select>
              </div>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                rows={2}
                placeholder="Share washroom cleanliness, lighting, safety, or parking experience..."
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-blue-600"
              >
                Post Review
              </button>
            </form>
            <div className="space-y-3">
              {listing.reviews.length === 0 ? (
                <p className="text-sm text-slate-500">No reviews yet.</p>
              ) : (
                listing.reviews.map((r) => (
                  <div key={r.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        {r.author} <span className="text-slate-400 font-normal">· {r.role}</span>
                      </span>
                      <span className="font-semibold text-amber-600">{r.rating}/5 · {r.date}</span>
                    </div>
                    <p className="text-sm text-slate-600">{r.comment}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Sticky Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-md space-y-5">
            <div>
              <p className="text-xs text-slate-500">Standard hourly rate</p>
              <div className="text-3xl font-extrabold text-slate-900 mt-0.5 tabular-nums">
                {formatCurrency(listing.pricing.hourly)}
                <span className="text-sm font-normal text-slate-500"> / hr</span>
              </div>
              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Full day (24h)</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(listing.pricing.daily)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Overnight (12h)</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(listing.pricing.overnight)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Heavy vehicle extra</span>
                  <span className="font-semibold text-slate-900">+{formatCurrency(listing.pricing.commercialSurcharge)}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Open slots</span>
                <span className="font-bold text-blue-700 tabular-nums">
                  {listing.availableSpaces} / {listing.totalCapacity}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Open days</span>
                <span className="text-slate-800">{listing.operatingDays.join(', ')}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={listing.availableSpaces === 0 || listing.temporaryUnavailable}
              onClick={() => navigate('booking', { parkingId: listing.id })}
              className="w-full py-3 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-bold hover:from-blue-700 hover:to-purple-700 disabled:opacity-40 shadow-sm"
            >
              {listing.availableSpaces === 0 ? 'Currently Full' : 'Choose Slots & Book'}
            </button>
            <p className="text-[11px] text-slate-500">{listing.cancellationPolicy}</p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-slate-900">Space owner</h3>
            <p className="font-semibold text-slate-800">{listing.ownerName}</p>
            <p className="text-slate-600 flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-blue-600" /> {listing.contactPhone}
            </p>
            <p className="text-slate-600 flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-purple-600" /> {listing.contactEmail}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

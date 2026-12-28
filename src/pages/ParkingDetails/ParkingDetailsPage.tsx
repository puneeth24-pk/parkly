import {
  ArrowLeft,
  Clock,
  Droplets,
  Lightbulb,
  Mail,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Star,
  Utensils,
  Video,
  Zap,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { ParklyMap } from '../../components/Map/ParklyMap';
import { useParkly } from '../../context/ParklyContext';
import { VEHICLE_TYPE_META } from '../../data/seedData';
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
        <p className="text-white font-semibold">Parking location not found.</p>
        <button
          type="button"
          onClick={() => navigate('explore')}
          className="px-4 py-2 rounded-lg bg-[#22E58B] text-[#05130C] text-sm font-semibold"
        >
          Back to Explore
        </button>
      </div>
    );
  }

  const originCoords = CITY_CENTERS[originCity] ?? CITY_CENTERS.Bengaluru;

  const facilityItems = [
    { key: 'cctv', label: '24/7 CCTV Surveillance', active: listing.facilities.cctv, icon: Video },
    { key: 'security', label: 'Security Personnel', active: listing.facilities.security, icon: ShieldCheck },
    { key: 'lighting', label: 'High-Mast Lighting', active: listing.facilities.lighting, icon: Lightbulb },
    { key: 'restrooms', label: 'Restrooms & Wash', active: listing.facilities.restrooms, icon: Droplets },
    { key: 'restaurants', label: 'Restaurant / Food Court', active: listing.facilities.restaurants, icon: Utensils },
    { key: 'water', label: 'Drinking Water', active: listing.facilities.water, icon: Droplets },
    { key: 'evCharging', label: 'EV Fast Charging', active: listing.facilities.evCharging, icon: Zap },
    { key: 'emergencyAssistance', label: 'Emergency Assistance', active: listing.facilities.emergencyAssistance, icon: Phone },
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
        onClick={() => navigate('explore')}
        className="text-sm text-slate-400 hover:text-[#22E58B] inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Explore Parking
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column */}
        <div className="lg:col-span-8 space-y-8">
          {/* Hero Gallery */}
          <div className="space-y-3">
            <div className="relative h-72 sm:h-96 rounded-2xl overflow-hidden border border-white/10 bg-[#0A101E]">
              <img
                src={listing.images[activeImage] ?? listing.images[0]}
                alt={listing.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/85 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#22E58B]">
                    {listing.city} · {listing.highway}
                    {listing.isSampleData ? ' · Sample Listing' : ''}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white mt-0.5">{listing.name}</h1>
                  <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#22E58B]" /> {listing.address}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-mono tabular-nums text-white bg-[#09101F]/80 px-3 py-1.5 rounded-lg border border-white/10">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  {listing.rating.toFixed(1)}
                  <span className="text-slate-400 font-sans text-xs">({listing.reviewCount})</span>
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
                    className={`h-16 w-24 rounded-lg overflow-hidden border-2 transition-colors ${
                      activeImage === i ? 'border-[#22E58B]' : 'border-white/10 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Overview */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">About This Facility</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{listing.description}</p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400 pt-2 font-mono tabular-nums">
              <span>Dimensions: {listing.dimensions}</span>
              <span>GPS: {listing.coordinates.lat.toFixed(4)}, {listing.coordinates.lng.toFixed(4)}</span>
              <span className="inline-flex items-center gap-1 font-sans">
                <Clock className="w-3.5 h-3.5 text-[#22E58B]" /> {listing.operatingHours}
              </span>
            </div>
          </section>

          {/* Capacity Breakdown */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">Bay Capacity by Vehicle Class</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(['truck', 'bus', 'car', 'bike', 'commercial'] as const).map((vt) => {
                const cap = listing.capacityByType[vt] ?? 0;
                return (
                  <div
                    key={vt}
                    className={`rounded-xl border p-3.5 ${
                      cap > 0 ? 'border-white/10 bg-[#0F172A]' : 'border-white/5 bg-[#0A101E] opacity-45'
                    }`}
                  >
                    <div className="text-xs text-slate-400">{VEHICLE_TYPE_META[vt].shortLabel}</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-white mt-1">
                      {cap}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Facilities */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">Facilities &amp; Security</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {facilityItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.key}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl border ${
                      item.active
                        ? 'border-white/10 bg-[#0F172A] text-white'
                        : 'border-white/5 bg-[#0A101E] text-slate-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm">
                      <Icon className={`w-4 h-4 ${item.active ? 'text-[#22E58B]' : 'text-slate-600'}`} />
                      {item.label}
                    </span>
                    <span className={`text-xs font-medium ${item.active ? 'text-[#22E58B]' : 'text-slate-600'}`}>
                      {item.active ? 'Available' : 'Not listed'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive Map & Route Calculation */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-white">Location &amp; Driving Route</h2>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">From:</span>
                <select
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  className="h-8 px-2.5 rounded-lg bg-[#0F172A] border border-white/15 text-white"
                >
                  {Object.keys(CITY_CENTERS).map((c) => (
                    <option key={c} value={c}>{c} Center</option>
                  ))}
                </select>
              </div>
            </div>

            <ParklyMap
              listings={[listing]}
              selectedParkingId={listing.id}
              routeOrigin={originCoords}
              routeDestination={listing.coordinates}
              onRouteSummary={setRouteSummary}
              heightClass="h-[380px]"
              showSearch={false}
            />

            {routeSummary && (
              <div className="flex items-center gap-4 text-xs text-slate-300 font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-[#22E58B]">
                  <Navigation className="w-3.5 h-3.5" />
                  {(routeSummary.distanceMeters / 1000).toFixed(1)} km from {originCity}
                </span>
                <span>·</span>
                <span>Est. drive time: {formatDurationMillis(routeSummary.durationMillis)}</span>
              </div>
            )}
          </section>

          {/* Reviews */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-white">Ratings &amp; Driver Reviews</h2>

            <form onSubmit={handleReviewSubmit} className="rounded-xl border border-white/10 bg-[#0F172A] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-white">Leave a review</span>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="h-8 px-2 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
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
                placeholder="Share bay access, lighting, safety, or rest-stop feedback..."
                className="w-full p-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-[#22E58B] hover:text-[#05130C] text-xs font-semibold text-white transition-colors"
              >
                Post Review
              </button>
            </form>

            <div className="space-y-3">
              {listing.reviews.length === 0 ? (
                <p className="text-sm text-slate-400">No reviews posted yet for this location.</p>
              ) : (
                listing.reviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-white/10 bg-[#0B1120] p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-semibold text-white">{r.author}</span>
                        <span className="text-slate-500"> · {r.role}</span>
                      </div>
                      <span className="font-mono text-amber-400">
                        {r.rating}/5 · {r.date}
                      </span>
                    </div>
                    <p className="text-sm text-slate-300">{r.comment}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right sticky booking sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border border-white/15 bg-[#0F172A] p-6 space-y-5">
            <div>
              <p className="text-xs text-slate-400">Standard rate</p>
              <div className="text-3xl font-bold font-mono tabular-nums text-white mt-0.5">
                {formatCurrency(listing.pricing.hourly)}
                <span className="text-sm font-sans font-normal text-slate-400"> / hour</span>
              </div>
              <div className="mt-2 space-y-1 text-xs text-slate-300 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="font-sans text-slate-400">Full Day (24h)</span>
                  <span>{formatCurrency(listing.pricing.daily)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-400">Overnight (12h)</span>
                  <span>{formatCurrency(listing.pricing.overnight)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-400">Commercial surcharge</span>
                  <span>+{formatCurrency(listing.pricing.commercialSurcharge)}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2 text-xs">
              <div className="flex justify-between font-mono tabular-nums">
                <span className="font-sans text-slate-400">Available Bays</span>
                <span className="text-[#22E58B] font-semibold">
                  {listing.availableSpaces} / {listing.totalCapacity}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Operating Days</span>
                <span className="text-slate-200">{listing.operatingDays.join(', ')}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={listing.availableSpaces === 0 || listing.temporaryUnavailable}
              onClick={() => navigate('booking', { parkingId: listing.id })}
              className="w-full py-3 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-bold hover:bg-[#18C978] disabled:opacity-40 transition-colors"
            >
              {listing.availableSpaces === 0 ? 'Currently Full' : 'Select Bay & Reserve'}
            </button>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Cancellation policy: {listing.cancellationPolicy}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B1120] p-5 space-y-2.5 text-xs">
            <h3 className="text-sm font-semibold text-white">Space Operator</h3>
            <p className="text-slate-200 font-medium">{listing.ownerName}</p>
            <p className="text-slate-400 flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#22E58B]" /> {listing.contactPhone}
            </p>
            <p className="text-slate-400 flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#22E58B]" /> {listing.contactEmail}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

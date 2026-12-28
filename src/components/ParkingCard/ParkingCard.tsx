import { Check, MapPin, ShieldCheck, Star, Zap } from 'lucide-react';
import { useState } from 'react';
import { VEHICLE_TYPE_META } from '../../data/seedData';
import { formatCurrency, formatDistance } from '../../services/googleMaps';
import type { ParkingListing } from '../../types';

interface ParkingCardProps {
  listing: ParkingListing;
  distanceKm?: number;
  selected?: boolean;
  comparing?: boolean;
  onViewDetails: () => void;
  onBookNow: () => void;
  onToggleCompare?: () => void;
  compact?: boolean;
}

export function ParkingCard({
  listing,
  distanceKm,
  selected,
  comparing,
  onViewDetails,
  onBookNow,
  onToggleCompare,
  compact = false,
}: ParkingCardProps) {
  const [imgError, setImgError] = useState(false);
  const occupancyPct = Math.round(
    ((listing.totalCapacity - listing.availableSpaces) / Math.max(1, listing.totalCapacity)) * 100
  );

  return (
    <article
      className={`group rounded-2xl overflow-hidden transition-all duration-200 border flex flex-col ${
        selected
          ? 'bg-[#131C30] border-[#22E58B]/70'
          : 'bg-[#0F172A]/90 border-white/10 hover:border-white/20'
      }`}
    >
      <div className={`relative overflow-hidden bg-[#0A101E] ${compact ? 'h-36' : 'h-48'}`}>
        {!imgError && listing.images[0] ? (
          <img
            src={listing.images[0]}
            alt={listing.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#13203A] via-[#0D1628] to-[#0A2620] flex flex-col items-center justify-center p-4 text-center">
            <MapPin className="w-7 h-7 text-[#22E58B]/80 mb-2" />
            <span className="text-xs font-medium text-slate-300">{listing.highway}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/85 via-[#070B14]/20 to-transparent" />
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-xs">
          <span className="text-slate-200 font-medium truncate">
            {listing.city} · {listing.highway}
          </span>
          <span className="text-white font-mono tabular-nums flex items-center gap-1 shrink-0">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            {listing.rating.toFixed(1)}
          </span>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={onViewDetails}
              className="text-left text-base font-semibold text-white hover:text-[#22E58B] transition-colors line-clamp-1"
            >
              {listing.name}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-400 line-clamp-1">
            {listing.address}
            {distanceKm !== undefined ? ` · ${formatDistance(distanceKm)} away` : ''}
          </p>
        </div>

        {/* Quiet unboxed metadata line */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
          <span>
            {listing.vehicleTypes.map((vt) => VEHICLE_TYPE_META[vt].shortLabel).join(' · ')}
          </span>
          {listing.isSampleData && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-slate-400">Sample listing</span>
            </>
          )}
        </div>

        {/* Availability bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className={listing.availableSpaces > 0 ? 'text-[#22E58B] font-medium' : 'text-rose-400 font-medium'}>
              {listing.availableSpaces} open of {listing.totalCapacity} bays
            </span>
            <span className="text-slate-400 font-mono">{occupancyPct}% filled</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                occupancyPct > 85 ? 'bg-amber-400' : 'bg-[#22E58B]'
              }`}
              style={{ width: `${Math.min(100, occupancyPct)}%` }}
            />
          </div>
        </div>

        {/* Key facility indicators */}
        <div className="flex items-center gap-3 text-xs text-slate-400">
          {listing.facilities.security && (
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#22E58B]" /> Security
            </span>
          )}
          {listing.facilities.evCharging && (
            <span className="inline-flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-[#22E58B]" /> EV
            </span>
          )}
          {listing.facilities.restaurants && <span>Dining</span>}
          {listing.facilities.restrooms && <span>Restrooms</span>}
        </div>

        <div className="mt-auto pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <div>
            <div className="text-lg font-bold text-white font-mono tabular-nums leading-tight">
              {formatCurrency(listing.pricing.hourly)}
              <span className="text-xs font-sans font-normal text-slate-400"> / hr</span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono tabular-nums">
              {formatCurrency(listing.pricing.daily)} / day
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onToggleCompare && (
              <button
                type="button"
                onClick={onToggleCompare}
                className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  comparing
                    ? 'border-[#22E58B] text-[#22E58B] bg-[#22E58B]/10'
                    : 'border-white/15 text-slate-300 hover:border-white/30 hover:text-white'
                }`}
              >
                {comparing && <Check className="w-3 h-3" />}
                Compare
              </button>
            )}
            <button
              type="button"
              onClick={onBookNow}
              disabled={listing.availableSpaces === 0 || listing.temporaryUnavailable}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#22E58B] text-[#05130C] hover:bg-[#18C978] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              Book Bay
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

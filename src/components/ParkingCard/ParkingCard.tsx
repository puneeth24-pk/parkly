import { Check, MapPin, Star } from 'lucide-react';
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

  const amenityTags: string[] = [];
  if (listing.facilities.restrooms) amenityTags.push('Washroom');
  if (listing.facilities.restaurants) amenityTags.push('Food');
  if (listing.facilities.evCharging) amenityTags.push('EV');
  if (listing.facilities.security) amenityTags.push('Security');
  if (listing.facilities.cctv) amenityTags.push('CCTV');

  return (
    <article
      className={`group rounded-2xl overflow-hidden transition-all duration-200 border flex flex-col bg-white ${
        selected
          ? 'border-blue-500 ring-2 ring-blue-100 shadow-md'
          : 'border-slate-200 hover:border-purple-300 hover:shadow-md'
      }`}
    >
      <div className={`relative overflow-hidden bg-slate-100 ${compact ? 'h-36' : 'h-44'}`}>
        {!imgError && listing.images[0] ? (
          <img
            src={listing.images[0]}
            alt={listing.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex flex-col items-center justify-center p-4 text-center">
            <MapPin className="w-6 h-6 text-purple-500 mb-1" />
            <span className="text-xs font-medium text-slate-600">{listing.highway}</span>
          </div>
        )}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur text-[11px] font-semibold text-slate-800 shadow-sm shrink-0">
              {listing.city}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-purple-600/90 text-[11px] font-semibold text-white shadow-sm truncate max-w-[130px]">
              {listing.highway}
            </span>
          </div>
          <div className="px-2 py-1 rounded-full bg-white/95 backdrop-blur text-[11px] font-semibold text-slate-800 shadow-sm flex items-center gap-1 shrink-0">
            <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
            {listing.rating.toFixed(1)}
          </div>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 gap-3">
        <div>
          <button
            type="button"
            onClick={onViewDetails}
            className="text-left text-base font-bold text-slate-900 hover:text-blue-600 transition-colors line-clamp-1"
          >
            {listing.name}
          </button>
          <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
            {listing.address}
            {distanceKm !== undefined ? ` · ${formatDistance(distanceKm)} away` : ''}
          </p>
        </div>

        {/* Vehicle & amenity text tags */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-medium">
            {listing.vehicleTypes.slice(0, 3).map((vt) => VEHICLE_TYPE_META[vt].shortLabel).join(', ')}
          </span>
          {amenityTags.slice(0, 3).map((tag) => (
            <span key={tag} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              {tag}
            </span>
          ))}
        </div>

        {/* Availability progress */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className={listing.availableSpaces > 0 ? 'text-blue-700 font-semibold' : 'text-rose-600 font-semibold'}>
              {listing.availableSpaces} open of {listing.totalCapacity} slots
            </span>
            <span className="text-slate-400">{occupancyPct}% full</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                occupancyPct > 85
                  ? 'bg-pink-500'
                  : 'bg-gradient-to-r from-blue-500 to-purple-500'
              }`}
              style={{ width: `${Math.min(100, occupancyPct)}%` }}
            />
          </div>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <div className="text-lg font-bold text-slate-900 tabular-nums leading-tight">
              {formatCurrency(listing.pricing.hourly)}
              <span className="text-xs font-normal text-slate-500"> / hr</span>
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              {formatCurrency(listing.pricing.daily)} / day
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleCompare && (
              <button
                type="button"
                onClick={onToggleCompare}
                className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  comparing
                    ? 'border-purple-500 text-purple-700 bg-purple-50'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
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
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-purple-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              Book Slots
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

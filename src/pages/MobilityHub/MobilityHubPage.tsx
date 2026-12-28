import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { HUB_ZONES, HighwayScene, type HubZoneInfo } from '../../components/ThreeDScene/HighwayScene';
import { useParkly } from '../../context/ParklyContext';

export function MobilityHubPage() {
  const { navigate } = useParkly();
  const [activeZone, setActiveZone] = useState<HubZoneInfo>(HUB_ZONES[0]);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-purple-700 uppercase tracking-wider">3D Preview</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Interactive highway mobility hub
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Click zones inside the 3D layout to inspect truck, bus, car, bike, and EV areas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('highways')}
          className="px-5 py-2.5 rounded-full bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700 inline-flex items-center gap-1.5 self-start md:self-auto"
        >
          Back to Highways <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-md">
        <HighwayScene onZoneSelect={setActiveZone} onBookZone={() => navigate('cities')} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Active zone</div>
          <div className="text-base font-bold text-slate-900 mt-0.5">{activeZone.title}</div>
          <div className="text-xs text-purple-700">{activeZone.category}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Availability</div>
          <div className="text-base font-bold text-blue-700 mt-0.5 tabular-nums">
            {activeZone.availableCount !== undefined
              ? `${activeZone.availableCount} open / ${activeZone.occupiedCount} occupied`
              : activeZone.capacityLabel}
          </div>
          <div className="text-xs text-slate-500">{activeZone.rateLabel || 'Shared amenity'}</div>
        </div>
        <div className="md:col-span-2 rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500 mb-1.5">Facilities</div>
          <div className="flex flex-wrap gap-2">
            {activeZone.facilities.map((f) => (
              <span key={f} className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

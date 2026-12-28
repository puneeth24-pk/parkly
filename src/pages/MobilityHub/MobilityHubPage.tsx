import { ArrowRight, Layers, Navigation, ShieldCheck, Zap } from 'lucide-react';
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
          <p className="text-xs font-medium text-[#22E58B]">Interactive 3D Infrastructure Experience</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            PARKLY Smart Highway Mobility Hub
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Orbit, zoom, and click parking zones, occupied bays, or service buildings to inspect
            real-time layout capacity across heavy trucks, coaches, EVs, motorcycles, and rest facilities.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('explore')}
          className="px-4 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978] transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start md:self-auto"
        >
          Book a Real Hub <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Main full-height 3D scene */}
      <HighwayScene
        onZoneSelect={setActiveZone}
        onBookZone={() => navigate('explore')}
      />

      {/* Zone Telemetry & Details Strip below viewport */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4 space-y-1">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#22E58B]" /> Active Zone
          </div>
          <div className="text-base font-semibold text-white">{activeZone.title}</div>
          <div className="text-xs text-slate-400">{activeZone.category}</div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4 space-y-1">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-[#22E58B]" /> Bay Availability
          </div>
          <div className="text-base font-semibold font-mono tabular-nums text-[#22E58B]">
            {activeZone.availableCount !== undefined
              ? `${activeZone.availableCount} open / ${activeZone.occupiedCount} occupied`
              : activeZone.capacityLabel}
          </div>
          <div className="text-xs text-slate-400">{activeZone.rateLabel || 'Shared highway amenity'}</div>
        </div>

        <div className="md:col-span-2 rounded-xl border border-white/10 bg-[#0F172A] p-4 space-y-2">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#22E58B]" /> Zone Facilities
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-slate-200">
            {activeZone.facilities.map((f) => (
              <span key={f} className="inline-flex items-center gap-1.5">
                <Zap className="w-3 h-3 text-[#22E58B]" /> {f}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

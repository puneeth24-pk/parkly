import { useParkly } from '../../context/ParklyContext';

export function Footer() {
  const { navigate, resetDemoData } = useParkly();

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 mt-12">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500 text-white font-extrabold text-xs flex items-center justify-center">
              P
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 font-display">
              Parkly
            </span>
          </div>
          <p className="text-sm text-slate-500 leading-relaxed max-w-xs">
            Simple, trusted parking for cities and highways — connecting drivers, landowners,
            hotels, washrooms, and EV stations in one place.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="text-slate-900 font-semibold">Explore</div>
          <button type="button" onClick={() => navigate('cities')} className="block hover:text-blue-600 transition-colors">
            City Parking
          </button>
          <button type="button" onClick={() => navigate('highways')} className="block hover:text-purple-600 transition-colors">
            Highway Corridors
          </button>
          <button type="button" onClick={() => navigate('explore')} className="block hover:text-blue-600 transition-colors">
            All Locations
          </button>
          <button type="button" onClick={() => navigate('mobility-hub')} className="block hover:text-purple-600 transition-colors">
            3D Hub Preview
          </button>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="text-slate-900 font-semibold">For Partners</div>
          <button type="button" onClick={() => navigate('list-space')} className="block hover:text-pink-600 transition-colors">
            List Your Space
          </button>
          <button type="button" onClick={() => navigate('owner-dashboard')} className="block hover:text-purple-600 transition-colors">
            Owner Portal
          </button>
          <button type="button" onClick={() => navigate('fleet-dashboard')} className="block hover:text-blue-600 transition-colors">
            Fleet Console
          </button>
          <button type="button" onClick={() => navigate('admin-dashboard')} className="block hover:text-slate-900 transition-colors">
            Admin Console
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div className="text-slate-900 font-semibold">Prototype Demo</div>
          <p className="text-xs leading-relaxed text-slate-500">
            Interactive investor prototype with sample locations, live street maps, owner uploads,
            and simulated slot checkout.
          </p>
          <button
            type="button"
            onClick={resetDemoData}
            className="text-xs font-semibold text-blue-600 hover:text-purple-600 hover:underline"
          >
            Reset demo data
          </button>
        </div>
      </div>

      <div className="border-t border-slate-100 py-4 px-4 sm:px-6 bg-slate-50/70">
        <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© 2026 Parkly Mobility. All rights reserved.</span>
          <span>Bengaluru · Hyderabad · Tirupati · Chennai</span>
        </div>
      </div>
    </footer>
  );
}

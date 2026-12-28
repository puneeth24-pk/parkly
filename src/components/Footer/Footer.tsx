import { useParkly } from '../../context/ParklyContext';

export function Footer() {
  const { navigate, resetDemoData } = useParkly();

  return (
    <footer className="border-t border-white/10 bg-[#05080F] text-slate-400">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="text-xl font-extrabold tracking-tight text-white font-display">PARKLY</div>
          <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
            Find Space. Park Smart. Earn More. Connecting parking-space owners, commercial fleets,
            and highway travellers across Bengaluru, Hyderabad, Tirupati, and Chennai.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="text-white font-semibold">Platform</div>
          <button type="button" onClick={() => navigate('explore')} className="block hover:text-[#22E58B] transition-colors">
            Explore Parking
          </button>
          <button type="button" onClick={() => navigate('list-space')} className="block hover:text-[#22E58B] transition-colors">
            List Your Space
          </button>
          <button type="button" onClick={() => navigate('mobility-hub')} className="block hover:text-[#22E58B] transition-colors">
            3D Mobility Hub
          </button>
          <button type="button" onClick={() => navigate('highway-services')} className="block hover:text-[#22E58B] transition-colors">
            Highway Services
          </button>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="text-white font-semibold">Dashboards</div>
          <button type="button" onClick={() => navigate('customer-dashboard')} className="block hover:text-[#22E58B] transition-colors">
            Customer Bookings
          </button>
          <button type="button" onClick={() => navigate('owner-dashboard')} className="block hover:text-[#22E58B] transition-colors">
            Owner Earnings
          </button>
          <button type="button" onClick={() => navigate('fleet-dashboard')} className="block hover:text-[#22E58B] transition-colors">
            Fleet Operations
          </button>
          <button type="button" onClick={() => navigate('admin-dashboard')} className="block hover:text-[#22E58B] transition-colors">
            Admin Console
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div className="text-white font-semibold">Demo Environment</div>
          <p className="text-xs leading-relaxed text-slate-400">
            Sample listings, pricing, and simulated checkout flows are provided for prototype
            demonstration. Live maps use Google Maps Platform where enabled.
          </p>
          <button
            type="button"
            onClick={resetDemoData}
            className="text-xs text-[#22E58B] hover:underline"
          >
            Reset sample data
          </button>
        </div>
      </div>

      <div className="border-t border-white/5 py-4 px-4 sm:px-6">
        <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© 2026 PARKLY Mobility Infrastructure. All rights reserved.</span>
          <span>Corridors: NH-44 · NH-48 · NH-65 · NH-71 · ORR</span>
        </div>
      </div>
    </footer>
  );
}

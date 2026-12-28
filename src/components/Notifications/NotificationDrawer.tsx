import { CheckCheck, X } from 'lucide-react';
import { useParkly } from '../../context/ParklyContext';

export function NotificationDrawer() {
  const {
    notifications,
    notificationsOpen,
    setNotificationsOpen,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
  } = useParkly();

  if (!notificationsOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close notifications backdrop"
        onClick={() => setNotificationsOpen(false)}
        className="flex-1 bg-black/50"
      />
      <aside className="w-full max-w-sm bg-[#0B1120] border-l border-white/10 h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Notifications</h2>
            <p className="text-xs text-slate-400">
              {notifications.filter((n) => !n.read).length} unread updates
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs text-[#22E58B] hover:underline flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark all read
            </button>
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/5">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">No notifications yet.</div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markNotificationRead(n.id);
                  if (n.targetPage) navigate(n.targetPage);
                }}
                className={`w-full text-left px-5 py-4 hover:bg-white/5 transition-colors ${
                  n.read ? 'opacity-70' : 'bg-[#22E58B]/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
                  <span className={n.read ? 'text-slate-400' : 'text-[#22E58B] font-medium capitalize'}>
                    {n.type}
                  </span>
                  <span>{n.timestamp}</span>
                </div>
                <p className="text-sm font-medium text-white">{n.title}</p>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{n.message}</p>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}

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
        className="flex-1 bg-slate-900/25 backdrop-blur-[1px]"
      />
      <aside className="w-full max-w-sm bg-white border-l border-slate-200 h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Notifications</h2>
            <p className="text-xs text-slate-500">
              {notifications.filter((n) => !n.read).length} unread updates
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Read all
            </button>
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No notifications yet.</div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markNotificationRead(n.id);
                  if (n.targetPage) navigate(n.targetPage);
                }}
                className={`w-full text-left px-5 py-4 hover:bg-slate-50 transition-colors ${
                  n.read ? 'opacity-70' : 'bg-blue-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                  <span className={n.read ? 'text-slate-500 capitalize' : 'text-purple-700 font-semibold capitalize'}>
                    {n.type}
                  </span>
                  <span>{n.timestamp}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}

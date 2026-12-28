/**
 * Firebase configuration detector & integration adapter.
 * When VITE_FIREBASE_* environment variables are provided, this module can be
 * paired with Firebase Auth & Firestore. Without credentials, PARKLY runs in
 * clearly labeled persistent Demo Mode using localStorage.
 */

export interface FirebaseStatus {
  configured: boolean;
  modeLabel: string;
  projectId: string | null;
}

export function getFirebaseStatus(): FirebaseStatus {
  const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim();
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim();
  const configured = Boolean(apiKey && projectId);

  return {
    configured,
    modeLabel: configured ? 'Firebase Connected' : 'Local Demo Persistence',
    projectId: configured ? projectId ?? null : null,
  };
}

export const STORAGE_KEYS = {
  users: 'parkly_users_v1',
  session: 'parkly_session_v1',
  listings: 'parkly_listings_v1',
  bookings: 'parkly_bookings_v1',
  fleet: 'parkly_fleet_v1',
  notifications: 'parkly_notifications_v1',
  settings: 'parkly_settings_v1',
};

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in demo mode
  }
}

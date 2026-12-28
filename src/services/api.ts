import type {
  AppNotification,
  Booking,
  BookingStatus,
  FleetVehicle,
  ParkingListing,
  PlatformSettings,
  User,
  UserRole,
} from '../types';

export interface BackendHealth {
  ok: boolean;
  database: 'disconnected' | 'connecting' | 'connected' | 'unconfigured' | 'error';
  mode: 'mongodb' | 'demo';
  dbName: string | null;
  adminConfigured: boolean;
}

// Keep session Bearer token strictly in memory (never localStorage/sessionStorage).
let authToken: string | null = null;

export function setApiToken(token: string | null): void {
  authToken = token;
}

export function getApiToken(): string | null {
  return authToken;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  try {
    const res = await fetch(path, { ...options, headers });
    const json = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      return { ok: false, status: res.status, error: json.error || `Request failed (${res.status})` };
    }
    return { ok: true, status: res.status, data: json };
  } catch {
    return { ok: false, status: 0, error: 'Unable to reach API server.' };
  }
}

export const parklyApi = {
  health: () => apiRequest<BackendHealth>('/api/health'),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    role: 'customer' | 'owner' | 'fleet';
    city: string;
    company?: string;
  }) =>
    apiRequest<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (email: string, password: string) =>
    apiRequest<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  setupAdmin: (payload: { email: string; password: string; name?: string }) =>
    apiRequest<{ token: string; user: User }>('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  demoLogin: (role: 'customer' | 'owner' | 'fleet') =>
    apiRequest<{ token: string; user: User }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  logout: () => apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  listUsers: () => apiRequest<{ users: User[] }>('/api/users'),
  updateMe: (patch: Partial<Pick<User, 'name' | 'phone' | 'city' | 'company'>>) =>
    apiRequest<{ user: User }>('/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  updateUserAdmin: (id: string, patch: { status?: User['status']; role?: UserRole }) =>
    apiRequest<{ user: User }>(`/api/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  listListings: () => apiRequest<{ listings: ParkingListing[] }>('/api/listings'),
  createListing: (
    payload: Omit<
      ParkingListing,
      'id' | 'createdAt' | 'rating' | 'reviewCount' | 'reviews' | 'approvalStatus' | 'isSampleData' | 'ownerId' | 'ownerName'
    >
  ) =>
    apiRequest<{ listing: ParkingListing }>('/api/listings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateListing: (id: string, patch: Partial<ParkingListing>) =>
    apiRequest<{ listing: ParkingListing }>(`/api/listings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  approveListing: (id: string, approvalStatus: ParkingListing['approvalStatus']) =>
    apiRequest<{ listing: ParkingListing }>(
      `/api/listings/${encodeURIComponent(id)}/approval`,
      { method: 'PATCH', body: JSON.stringify({ approvalStatus }) }
    ),
  deleteListing: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/listings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  addReview: (listingId: string, rating: number, comment: string) =>
    apiRequest<{ listing: ParkingListing }>(
      `/api/listings/${encodeURIComponent(listingId)}/reviews`,
      { method: 'POST', body: JSON.stringify({ rating, comment }) }
    ),

  listBookings: () => apiRequest<{ bookings: Booking[] }>('/api/bookings'),
  createBooking: (payload: {
    parkingId: string;
    vehicleType: Booking['vehicleType'];
    vehicleNumber: string;
    slotLabels: string[];
    quantity: number;
    arrivalTime: string;
    departureTime: string;
    durationHours: number;
    paymentMode: string;
    isFleetBooking?: boolean;
  }) =>
    apiRequest<{ booking: Booking; availableSpaces: number }>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBookingStatus: (bookingId: string, status: BookingStatus) =>
    apiRequest<{ booking: Booking }>(
      `/api/bookings/${encodeURIComponent(bookingId)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    ),

  listFleet: () => apiRequest<{ fleetVehicles: FleetVehicle[] }>('/api/fleet'),
  addFleetVehicle: (payload: Omit<FleetVehicle, 'id'>) =>
    apiRequest<{ vehicle: FleetVehicle }>('/api/fleet', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateFleetVehicle: (id: string, patch: Partial<FleetVehicle>) =>
    apiRequest<{ vehicle: FleetVehicle }>(`/api/fleet/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteFleetVehicle: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/fleet/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  listNotifications: () => apiRequest<{ notifications: AppNotification[] }>('/api/notifications'),
  markNotificationRead: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
    }),
  markAllNotificationsRead: () =>
    apiRequest<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),

  getSettings: () => apiRequest<{ settings: PlatformSettings; mode: 'mongodb' | 'demo' }>('/api/settings'),
  updateSettings: (patch: Partial<PlatformSettings>) =>
    apiRequest<{ settings: PlatformSettings }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
};

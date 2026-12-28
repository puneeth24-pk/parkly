import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_USERS,
  INITIAL_BOOKINGS,
  INITIAL_FLEET,
  INITIAL_LISTINGS,
  INITIAL_NOTIFICATIONS,
} from '../data/seedData';
import { parklyApi, setApiToken } from '../services/api';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '../services/firebase';
import type {
  AppNotification,
  Booking,
  BookingStatus,
  FleetVehicle,
  PageId,
  ParkingListing,
  PlatformSettings,
  SearchPrefill,
  User,
  UserRole,
} from '../types';

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

interface ParklyContextValue {
  activePage: PageId;
  navigate: (page: PageId, options?: { parkingId?: string; scrollTop?: boolean }) => void;
  selectedParkingId: string;
  setSelectedParkingId: (id: string) => void;
  searchPrefill: SearchPrefill;
  setSearchPrefill: (prefill: SearchPrefill) => void;

  // Backend mode
  backendMode: 'mongodb' | 'demo';
  adminConfigured: boolean;

  // Auth & Users
  users: User[];
  currentUser: User | null;
  loginDemo: (role: UserRole) => void;
  loginWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  setupAdminAccount: (data: { email: string; password: string; name?: string }) => Promise<{ ok: boolean; error?: string }>;
  registerUser: (data: {
    name: string;
    email: string;
    password?: string;
    phone: string;
    role: UserRole;
    city: string;
    company?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (patch: Partial<User>) => void;
  updateUserStatus: (userId: string, status: User['status']) => void;
  updateUserRole: (userId: string, role: UserRole) => void;

  // Listings
  listings: ParkingListing[];
  addListing: (listing: Omit<ParkingListing, 'id' | 'createdAt' | 'rating' | 'reviewCount' | 'reviews' | 'approvalStatus' | 'isSampleData'>) => ParkingListing;
  updateListing: (id: string, patch: Partial<ParkingListing>) => void;
  deleteListing: (id: string) => void;
  approveListing: (id: string, status: ParkingListing['approvalStatus']) => void;
  dismissReport: (id: string) => void;
  addReview: (listingId: string, rating: number, comment: string) => void;

  // Bookings
  bookings: Booking[];
  createBooking: (booking: Omit<Booking, 'id' | 'createdAt'>) => Booking;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;

  // Fleet
  fleetVehicles: FleetVehicle[];
  addFleetVehicle: (vehicle: Omit<FleetVehicle, 'id'>) => void;
  updateFleetVehicle: (id: string, patch: Partial<FleetVehicle>) => void;
  deleteFleetVehicle: (id: string) => void;

  // Compare
  compareIds: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;

  // Notifications
  notifications: AppNotification[];
  unreadCount: number;
  notificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushNotification: (n: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => void;

  // Platform settings
  platformSettings: PlatformSettings;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => void;

  // Maps quota banner state
  mapsQuotaExceeded: boolean;
  dismissMapsQuotaBanner: () => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (message: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;

  // Reset demo data
  resetDemoData: () => void;
}

const ParklyContext = createContext<ParklyContextValue | null>(null);

function makeBookingId(): string {
  const num = Math.floor(100000 + Math.random() * 899999);
  return `PKL-${num}`;
}

const PAGE_TO_HASH: Record<PageId, string> = {
  home: '#/',
  cities: '#/cities',
  highways: '#/highways',
  explore: '#/explore',
  'parking-details': '#/parking',
  'list-space': '#/list-space',
  booking: '#/booking',
  'mobility-hub': '#/3d-hub',
  'highway-services': '#/services',
  'owner-dashboard': '#/owner',
  'customer-dashboard': '#/my-bookings',
  'fleet-dashboard': '#/fleet',
  'admin-dashboard': '#/admin',
  auth: '#/auth',
  profile: '#/profile',
};

function parseHashRoute(): { page: PageId; parkingId?: string } {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, idPart] = raw.split('/').filter(Boolean);
  switch (pathPart) {
    case 'cities':
      return { page: 'cities' };
    case 'highways':
      return { page: 'highways' };
    case 'explore':
      return { page: 'explore' };
    case 'parking':
      return { page: 'parking-details', parkingId: idPart };
    case 'list-space':
      return { page: 'list-space' };
    case 'booking':
      return { page: 'booking', parkingId: idPart };
    case '3d-hub':
      return { page: 'mobility-hub' };
    case 'services':
      return { page: 'highway-services' };
    case 'owner':
      return { page: 'owner-dashboard' };
    case 'my-bookings':
      return { page: 'customer-dashboard' };
    case 'fleet':
      return { page: 'fleet-dashboard' };
    case 'admin':
      return { page: 'admin-dashboard' };
    case 'auth':
      return { page: 'auth' };
    case 'profile':
      return { page: 'profile' };
    default:
      return { page: 'home' };
  }
}

export function ParklyProvider({ children }: { children: React.ReactNode }) {
  const [activePage, setActivePage] = useState<PageId>(() => parseHashRoute().page);
  const [selectedParkingId, setSelectedParkingId] = useState<string>(
    () => parseHashRoute().parkingId || INITIAL_LISTINGS[0].id
  );
  const [searchPrefill, setSearchPrefill] = useState<SearchPrefill>({
    query: '',
    vehicleType: 'all',
    arrival: '2026-12-28T10:00',
    departure: '2026-12-28T18:00',
  });

  const [users, setUsers] = useState<User[]>(() => loadFromStorage(STORAGE_KEYS.users, DEMO_USERS));
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    loadFromStorage<string | null>(STORAGE_KEYS.session, null)
  );
  const [listings, setListings] = useState<ParkingListing[]>(() =>
    loadFromStorage(STORAGE_KEYS.listings, INITIAL_LISTINGS)
  );
  const [bookings, setBookings] = useState<Booking[]>(() =>
    loadFromStorage(STORAGE_KEYS.bookings, INITIAL_BOOKINGS)
  );
  const [fleetVehicles, setFleetVehicles] = useState<FleetVehicle[]>(() =>
    loadFromStorage(STORAGE_KEYS.fleet, INITIAL_FLEET)
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadFromStorage(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(() =>
    loadFromStorage(STORAGE_KEYS.settings, DEFAULT_PLATFORM_SETTINGS)
  );

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [backendMode, setBackendMode] = useState<'mongodb' | 'demo'>('demo');
  const [adminConfigured, setAdminConfigured] = useState(true);

  const loadProtectedData = useCallback(async (role: UserRole) => {
    const [bRes, fRes, nRes, lRes, uRes] = await Promise.all([
      parklyApi.listBookings(),
      parklyApi.listFleet(),
      parklyApi.listNotifications(),
      parklyApi.listListings(),
      role === 'admin' ? parklyApi.listUsers() : Promise.resolve(null),
    ]);
    if (bRes.ok && bRes.data) setBookings(bRes.data.bookings);
    if (fRes.ok && fRes.data) setFleetVehicles(fRes.data.fleetVehicles);
    if (nRes.ok && nRes.data) setNotifications(nRes.data.notifications);
    if (lRes.ok && lRes.data) setListings(lRes.data.listings);
    if (uRes && uRes.ok && uRes.data) setUsers(uRes.data.users);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const h = await parklyApi.health();
      if (!active || !h.ok || !h.data) return;
      setBackendMode(h.data.mode);
      setAdminConfigured(h.data.adminConfigured);
      if (h.data.mode === 'mongodb') {
        const [lRes, sRes] = await Promise.all([
          parklyApi.listListings(),
          parklyApi.getSettings(),
        ]);
        if (!active) return;
        if (lRes.ok && lRes.data && lRes.data.listings.length > 0) {
          setListings(lRes.data.listings);
        }
        if (sRes.ok && sRes.data) {
          setPlatformSettings(sRes.data.settings);
        }
        // Require explicit login when backed by MongoDB (tokens live in memory only)
        setCurrentUserId(null);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (backendMode === 'demo') saveToStorage(STORAGE_KEYS.users, users);
  }, [users, backendMode]);

  useEffect(() => {
    if (backendMode === 'demo') saveToStorage(STORAGE_KEYS.session, currentUserId);
  }, [currentUserId, backendMode]);

  useEffect(() => {
    if (backendMode === 'demo') saveToStorage(STORAGE_KEYS.listings, listings);
  }, [listings, backendMode]);

  useEffect(() => {
    if (backendMode === 'demo') saveToStorage(STORAGE_KEYS.bookings, bookings);
  }, [bookings, backendMode]);

  useEffect(() => {
    if (backendMode === 'demo') saveToStorage(STORAGE_KEYS.fleet, fleetVehicles);
  }, [fleetVehicles, backendMode]);

  useEffect(() => {
    if (backendMode === 'demo') saveToStorage(STORAGE_KEYS.notifications, notifications);
  }, [notifications, backendMode]);

  useEffect(() => {
    if (backendMode === 'demo') saveToStorage(STORAGE_KEYS.settings, platformSettings);
  }, [platformSettings, backendMode]);

  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? null,
    [users, currentUserId]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const showToast = useCallback(
    (message: string, variant: ToastMessage['variant'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushNotification = useCallback(
    (n: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => {
      const item: AppNotification = {
        ...n,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: 'Just now',
        read: false,
      };
      setNotifications((prev) => [item, ...prev].slice(0, 25));
    },
    []
  );

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setActivePage(parsed.page);
      if (parsed.parkingId) setSelectedParkingId(parsed.parkingId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback(
    (page: PageId, options?: { parkingId?: string; scrollTop?: boolean }) => {
      const nextParkingId = options?.parkingId;
      if (nextParkingId) {
        setSelectedParkingId(nextParkingId);
      }
      setActivePage(page);
      setNotificationsOpen(false);
      const baseHash = PAGE_TO_HASH[page] || '#/';
      const nextHash =
        (page === 'parking-details' || page === 'booking') && (nextParkingId || selectedParkingId)
          ? `${baseHash}/${encodeURIComponent(nextParkingId || selectedParkingId)}`
          : baseHash;
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
      if (options?.scrollTop !== false) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [selectedParkingId]
  );

  const loginDemo = useCallback(
    (role: UserRole) => {
      const dashMap: Record<UserRole, PageId> = {
        customer: 'customer-dashboard',
        owner: 'owner-dashboard',
        fleet: 'fleet-dashboard',
        admin: 'admin-dashboard',
      };
      if (backendMode === 'mongodb') {
        if (role === 'admin') {
          showToast('Please sign in with the administrator password on MongoDB mode.', 'info');
          navigate('auth');
          return;
        }
        void (async () => {
          const res = await parklyApi.demoLogin(role);
          if (!res.ok || !res.data) {
            showToast(res.error || 'Demo sign-in failed.', 'error');
            return;
          }
          setApiToken(res.data.token);
          setUsers((prev) =>
            prev.some((u) => u.id === res.data!.user.id)
              ? prev.map((u) => (u.id === res.data!.user.id ? res.data!.user : u))
              : [res.data!.user, ...prev]
          );
          setCurrentUserId(res.data.user.id);
          await loadProtectedData(res.data.user.role);
          showToast(`Signed in as ${res.data.user.name} (${role.toUpperCase()} demo)`);
          navigate(dashMap[role]);
        })();
        return;
      }
      const demo = users.find((u) => u.role === role && u.isDemoAccount) ?? users.find((u) => u.role === role);
      if (demo) {
        setCurrentUserId(demo.id);
        showToast(`Signed in as ${demo.name} (${role.toUpperCase()} demo)`);
        navigate(dashMap[role]);
      }
    },
    [backendMode, loadProtectedData, users, navigate, showToast]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const dashMap: Record<UserRole, PageId> = {
        customer: 'customer-dashboard',
        owner: 'owner-dashboard',
        fleet: 'fleet-dashboard',
        admin: 'admin-dashboard',
      };
      if (backendMode === 'mongodb') {
        const res = await parklyApi.login(email.trim().toLowerCase(), password);
        if (!res.ok || !res.data) {
          return { ok: false, error: res.error || 'Invalid email or password.' };
        }
        setApiToken(res.data.token);
        setUsers((prev) =>
          prev.some((u) => u.id === res.data!.user.id)
            ? prev.map((u) => (u.id === res.data!.user.id ? res.data!.user : u))
            : [res.data!.user, ...prev]
        );
        setCurrentUserId(res.data.user.id);
        await loadProtectedData(res.data.user.role);
        showToast(`Welcome back, ${res.data.user.name}`);
        navigate(dashMap[res.data.user.role]);
        return { ok: true };
      }
      const clean = email.trim().toLowerCase();
      const match = users.find((u) => u.email.toLowerCase() === clean);
      if (!match) {
        return { ok: false, error: 'No account found with that email. Use a demo account or register.' };
      }
      if (match.status === 'suspended') {
        return { ok: false, error: 'This account has been suspended by an administrator.' };
      }
      setCurrentUserId(match.id);
      showToast(`Welcome back, ${match.name}`);
      navigate(dashMap[match.role]);
      return { ok: true };
    },
    [backendMode, loadProtectedData, users, navigate, showToast]
  );

  const setupAdminAccount = useCallback(
    async (data: { email: string; password: string; name?: string }) => {
      const res = await parklyApi.setupAdmin(data);
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error || 'Unable to configure admin account.' };
      }
      setApiToken(res.data.token);
      setAdminConfigured(true);
      setUsers((prev) =>
        prev.some((u) => u.id === res.data!.user.id)
          ? prev.map((u) => (u.id === res.data!.user.id ? res.data!.user : u))
          : [res.data!.user, ...prev]
      );
      setCurrentUserId(res.data.user.id);
      await loadProtectedData('admin');
      showToast('Admin password configured and signed in.');
      navigate('admin-dashboard');
      return { ok: true };
    },
    [loadProtectedData, navigate, showToast]
  );

  const registerUser = useCallback(
    async (data: {
      name: string;
      email: string;
      password?: string;
      phone: string;
      role: UserRole;
      city: string;
      company?: string;
    }) => {
      const dashMap: Record<UserRole, PageId> = {
        customer: 'customer-dashboard',
        owner: 'owner-dashboard',
        fleet: 'fleet-dashboard',
        admin: 'admin-dashboard',
      };
      if (backendMode === 'mongodb') {
        const safeRole = data.role === 'admin' ? 'customer' : data.role;
        const res = await parklyApi.register({
          name: data.name.trim(),
          email: data.email.trim().toLowerCase(),
          password: data.password || '',
          phone: data.phone.trim(),
          role: safeRole,
          city: data.city.trim() || 'Bengaluru',
          company: data.company?.trim() || undefined,
        });
        if (!res.ok || !res.data) {
          return { ok: false, error: res.error || 'Registration failed.' };
        }
        setApiToken(res.data.token);
        setUsers((prev) => [res.data!.user, ...prev]);
        setCurrentUserId(res.data.user.id);
        await loadProtectedData(res.data.user.role);
        showToast(`Account created for ${res.data.user.name}`);
        navigate(dashMap[res.data.user.role]);
        return { ok: true };
      }
      const clean = data.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === clean)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const newUser: User = {
        id: `user-${Date.now()}`,
        name: data.name.trim(),
        email: clean,
        phone: data.phone.trim(),
        role: data.role,
        city: data.city.trim() || 'Bengaluru',
        company: data.company?.trim(),
        joinedDate: new Date().toISOString().slice(0, 10),
        status: 'active',
        isDemoAccount: false,
      };
      setUsers((prev) => [newUser, ...prev]);
      setCurrentUserId(newUser.id);
      showToast(`Account created for ${newUser.name}`);
      navigate(dashMap[newUser.role]);
      return { ok: true };
    },
    [backendMode, loadProtectedData, users, navigate, showToast]
  );

  const logout = useCallback(() => {
    if (backendMode === 'mongodb') {
      void parklyApi.logout();
      setApiToken(null);
    }
    setCurrentUserId(null);
    showToast('Signed out of PARKLY', 'info');
    navigate('home');
  }, [backendMode, navigate, showToast]);

  const updateProfile = useCallback(
    (patch: Partial<User>) => {
      if (!currentUserId) return;
      setUsers((prev) => prev.map((u) => (u.id === currentUserId ? { ...u, ...patch } : u)));
      if (backendMode === 'mongodb') {
        void parklyApi.updateMe({
          name: patch.name,
          phone: patch.phone,
          city: patch.city,
          company: patch.company,
        });
      }
      showToast('Profile updated');
    },
    [backendMode, currentUserId, showToast]
  );

  const updateUserStatus = useCallback(
    (userId: string, status: User['status']) => {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status } : u)));
      if (backendMode === 'mongodb') {
        void parklyApi.updateUserAdmin(userId, { status });
      }
      showToast(`User status updated to ${status}`);
    },
    [backendMode, showToast]
  );

  const updateUserRole = useCallback(
    (userId: string, role: UserRole) => {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
      if (backendMode === 'mongodb') {
        void parklyApi.updateUserAdmin(userId, { role });
      }
      showToast(`User role updated to ${role}`);
    },
    [backendMode, showToast]
  );

  const addListing = useCallback(
    (
      data: Omit<
        ParkingListing,
        'id' | 'createdAt' | 'rating' | 'reviewCount' | 'reviews' | 'approvalStatus' | 'isSampleData'
      >
    ) => {
      const created: ParkingListing = {
        ...data,
        id: `pk-custom-${Date.now()}`,
        rating: 4.5,
        reviewCount: 0,
        reviews: [],
        approvalStatus: platformSettings.autoApproveVerifiedOwners ? 'approved' : 'approved',
        isSampleData: false,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setListings((prev) => [created, ...prev]);
      if (backendMode === 'mongodb') {
        const { ownerId: _oi, ownerName: _on, ...payload } = data;
        void parklyApi.createListing(payload).then((res) => {
          if (res.ok && res.data) {
            setListings((prev) =>
              prev.map((l) => (l.id === created.id ? res.data!.listing : l))
            );
          }
        });
      }
      pushNotification({
        title: 'New Parking Space Published',
        message: `${created.name} (${created.city}) is now live in Explore Parking.`,
        type: 'approval',
        targetPage: 'explore',
      });
      showToast(`${created.name} published to PARKLY!`);
      return created;
    },
    [backendMode, platformSettings.autoApproveVerifiedOwners, pushNotification, showToast]
  );

  const updateListing = useCallback(
    (id: string, patch: Partial<ParkingListing>) => {
      setListings((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
      if (backendMode === 'mongodb') {
        void parklyApi.updateListing(id, patch);
      }
      showToast('Parking listing updated');
    },
    [backendMode, showToast]
  );

  const deleteListing = useCallback(
    (id: string) => {
      setListings((prev) => prev.filter((l) => l.id !== id));
      setCompareIds((prev) => prev.filter((cid) => cid !== id));
      if (backendMode === 'mongodb') {
        void parklyApi.deleteListing(id);
      }
      showToast('Parking listing removed', 'info');
    },
    [backendMode, showToast]
  );

  const approveListing = useCallback(
    (id: string, status: ParkingListing['approvalStatus']) => {
      const target = listings.find((l) => l.id === id);
      setListings((prev) =>
        prev.map((l) => (l.id === id ? { ...l, approvalStatus: status } : l))
      );
      if (backendMode === 'mongodb') {
        void parklyApi.approveListing(id, status);
      }
      if (target) {
        pushNotification({
          title: `Listing ${status === 'approved' ? 'Approved' : 'Rejected'}`,
          message: `${target.name} has been marked as ${status}.`,
          type: 'approval',
          targetPage: 'admin-dashboard',
        });
      }
      showToast(`Listing marked ${status}`);
    },
    [backendMode, listings, pushNotification, showToast]
  );

  const dismissReport = useCallback(
    (id: string) => {
      setListings((prev) =>
        prev.map((l) => (l.id === id ? { ...l, reported: false, reportReason: undefined } : l))
      );
      if (backendMode === 'mongodb') {
        void parklyApi.updateListing(id, { reported: false, reportReason: '' });
      }
      showToast('Report resolved');
    },
    [backendMode, showToast]
  );

  const addReview = useCallback(
    (listingId: string, rating: number, comment: string) => {
      const author = currentUser?.name ?? 'Verified Driver';
      const role = currentUser?.role === 'fleet' ? 'Fleet Operator' : 'Highway Traveller';
      setListings((prev) =>
        prev.map((l) => {
          if (l.id !== listingId) return l;
          const nextReviews = [
            {
              id: `rev-${Date.now()}`,
              author,
              role,
              rating,
              date: new Date().toISOString().slice(0, 10),
              comment,
            },
            ...l.reviews,
          ];
          const nextCount = l.reviewCount + 1;
          const nextRating = Number(
            ((l.rating * l.reviewCount + rating) / nextCount).toFixed(1)
          );
          return { ...l, reviews: nextReviews, reviewCount: nextCount, rating: nextRating };
        })
      );
      if (backendMode === 'mongodb') {
        void parklyApi.addReview(listingId, rating, comment).then((res) => {
          if (res.ok && res.data?.listing) {
            setListings((prev) =>
              prev.map((l) => (l.id === listingId ? res.data!.listing : l))
            );
          }
        });
      }
      showToast('Review added');
    },
    [backendMode, currentUser, showToast]
  );

  const createBooking = useCallback(
    (data: Omit<Booking, 'id' | 'createdAt'>) => {
      const created: Booking = {
        ...data,
        id: makeBookingId(),
        createdAt: new Date().toISOString(),
      };
      setBookings((prev) => [created, ...prev]);
      setListings((prev) =>
        prev.map((l) =>
          l.id === created.parkingId
            ? { ...l, availableSpaces: Math.max(0, l.availableSpaces - created.quantity) }
            : l
        )
      );
      if (backendMode === 'mongodb') {
        void parklyApi
          .createBooking({
            parkingId: data.parkingId,
            vehicleType: data.vehicleType,
            vehicleNumber: data.vehicleNumber,
            slotLabels: data.slotLabels,
            quantity: data.quantity,
            arrivalTime: data.arrivalTime,
            departureTime: data.departureTime,
            durationHours: data.durationHours,
            paymentMode: data.paymentMode,
            isFleetBooking: data.isFleetBooking,
          })
          .then((res) => {
            if (res.ok && res.data) {
              setBookings((prev) =>
                prev.map((b) => (b.id === created.id ? res.data!.booking : b))
              );
              setListings((prev) =>
                prev.map((l) =>
                  l.id === data.parkingId
                    ? { ...l, availableSpaces: res.data!.availableSpaces }
                    : l
                )
              );
            } else if (!res.ok) {
              showToast(res.error || 'Could not save booking to server.', 'error');
            }
          });
      }
      pushNotification({
        title: `Booking Confirmed · ${created.id}`,
        message: `${created.quantity} bay(s) reserved at ${created.parkingName}.`,
        type: created.isFleetBooking ? 'fleet' : 'booking',
        targetPage: created.isFleetBooking ? 'fleet-dashboard' : 'customer-dashboard',
      });
      showToast(`Reservation ${created.id} confirmed`);
      return created;
    },
    [backendMode, pushNotification, showToast]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus) => {
      const existing = bookings.find((b) => b.id === bookingId);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status,
                paymentStatus: status === 'cancelled' || status === 'rejected' ? 'refunded' : b.paymentStatus,
              }
            : b
        )
      );
      if (existing && (status === 'cancelled' || status === 'rejected')) {
        setListings((prev) =>
          prev.map((l) =>
            l.id === existing.parkingId
              ? {
                  ...l,
                  availableSpaces: Math.min(l.totalCapacity, l.availableSpaces + existing.quantity),
                }
              : l
          )
        );
      }
      if (backendMode === 'mongodb') {
        void parklyApi.updateBookingStatus(bookingId, status);
      }
      if (existing) {
        pushNotification({
          title: `Booking ${status.charAt(0).toUpperCase() + status.slice(1)}`,
          message: `${existing.id} at ${existing.parkingName} is now ${status}.`,
          type: 'booking',
        });
      }
      showToast(`Booking ${bookingId} updated to ${status}`);
    },
    [backendMode, bookings, pushNotification, showToast]
  );

  const addFleetVehicle = useCallback(
    (vehicle: Omit<FleetVehicle, 'id'>) => {
      const created: FleetVehicle = { ...vehicle, id: `fv-${Date.now()}` };
      setFleetVehicles((prev) => [created, ...prev]);
      if (backendMode === 'mongodb') {
        void parklyApi.addFleetVehicle(vehicle).then((res) => {
          if (res.ok && res.data?.vehicle) {
            setFleetVehicles((prev) =>
              prev.map((v) => (v.id === created.id ? res.data!.vehicle : v))
            );
          }
        });
      }
      showToast(`Vehicle ${created.registrationNumber} registered`);
    },
    [backendMode, showToast]
  );

  const updateFleetVehicle = useCallback(
    (id: string, patch: Partial<FleetVehicle>) => {
      setFleetVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
      if (backendMode === 'mongodb') {
        void parklyApi.updateFleetVehicle(id, patch);
      }
      showToast('Fleet vehicle updated');
    },
    [backendMode, showToast]
  );

  const deleteFleetVehicle = useCallback(
    (id: string) => {
      setFleetVehicles((prev) => prev.filter((v) => v.id !== id));
      if (backendMode === 'mongodb') {
        void parklyApi.deleteFleetVehicle(id);
      }
      showToast('Vehicle removed from fleet', 'info');
    },
    [backendMode, showToast]
  );

  const toggleCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= 3) {
          showToast('Compare up to 3 parking locations at once', 'info');
          return prev;
        }
        return [...prev, id];
      });
    },
    [showToast]
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      if (backendMode === 'mongodb') {
        void parklyApi.markNotificationRead(id);
      }
    },
    [backendMode]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (backendMode === 'mongodb') {
      void parklyApi.markAllNotificationsRead();
    }
  }, [backendMode]);

  const updatePlatformSettings = useCallback(
    (patch: Partial<PlatformSettings>) => {
      setPlatformSettings((prev) => ({ ...prev, ...patch }));
      if (backendMode === 'mongodb') {
        void parklyApi.updateSettings(patch);
      }
      showToast('Platform settings saved');
    },
    [backendMode, showToast]
  );

  const resetDemoData = useCallback(() => {
    setUsers(DEMO_USERS);
    setListings(INITIAL_LISTINGS);
    setBookings(INITIAL_BOOKINGS);
    setFleetVehicles(INITIAL_FLEET);
    setNotifications(INITIAL_NOTIFICATIONS);
    setPlatformSettings(DEFAULT_PLATFORM_SETTINGS);
    setCompareIds([]);
    showToast('Demo data restored to defaults', 'info');
  }, [showToast]);

  const value = useMemo<ParklyContextValue>(
    () => ({
      activePage,
      navigate,
      selectedParkingId,
      setSelectedParkingId,
      searchPrefill,
      setSearchPrefill,
      backendMode,
      adminConfigured,
      users,
      currentUser,
      loginDemo,
      loginWithEmail,
      setupAdminAccount,
      registerUser,
      logout,
      updateProfile,
      updateUserStatus,
      updateUserRole,
      listings,
      addListing,
      updateListing,
      deleteListing,
      approveListing,
      dismissReport,
      addReview,
      bookings,
      createBooking,
      updateBookingStatus,
      fleetVehicles,
      addFleetVehicle,
      updateFleetVehicle,
      deleteFleetVehicle,
      compareIds,
      toggleCompare,
      clearCompare,
      notifications,
      unreadCount,
      notificationsOpen,
      setNotificationsOpen,
      markNotificationRead,
      markAllNotificationsRead,
      pushNotification,
      platformSettings,
      updatePlatformSettings,
      mapsQuotaExceeded,
      dismissMapsQuotaBanner: () => setMapsQuotaExceeded(false),
      toasts,
      showToast,
      dismissToast,
      resetDemoData,
    }),
    [
      activePage,
      navigate,
      selectedParkingId,
      searchPrefill,
      backendMode,
      adminConfigured,
      users,
      currentUser,
      loginDemo,
      loginWithEmail,
      setupAdminAccount,
      registerUser,
      logout,
      updateProfile,
      updateUserStatus,
      updateUserRole,
      listings,
      addListing,
      updateListing,
      deleteListing,
      approveListing,
      dismissReport,
      addReview,
      bookings,
      createBooking,
      updateBookingStatus,
      fleetVehicles,
      addFleetVehicle,
      updateFleetVehicle,
      deleteFleetVehicle,
      compareIds,
      toggleCompare,
      clearCompare,
      notifications,
      unreadCount,
      notificationsOpen,
      markNotificationRead,
      markAllNotificationsRead,
      pushNotification,
      platformSettings,
      updatePlatformSettings,
      mapsQuotaExceeded,
      toasts,
      showToast,
      dismissToast,
      resetDemoData,
    ]
  );

  return <ParklyContext.Provider value={value}>{children}</ParklyContext.Provider>;
}

export function useParkly() {
  const ctx = useContext(ParklyContext);
  if (!ctx) throw new Error('useParkly must be used inside ParklyProvider');
  return ctx;
}

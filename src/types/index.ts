export type UserRole = 'customer' | 'owner' | 'fleet' | 'admin';

export type VehicleType = 'truck' | 'bus' | 'car' | 'bike' | 'commercial';

export type PageId =
  | 'home'
  | 'cities'
  | 'highways'
  | 'explore'
  | 'parking-details'
  | 'list-space'
  | 'booking'
  | 'mobility-hub'
  | 'highway-services'
  | 'owner-dashboard'
  | 'customer-dashboard'
  | 'fleet-dashboard'
  | 'admin-dashboard'
  | 'auth'
  | 'profile';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  company?: string;
  city: string;
  joinedDate: string;
  status: 'active' | 'suspended';
  savedVehicles?: string[];
  isDemoAccount?: boolean;
}

export interface FacilityFlags {
  cctv: boolean;
  security: boolean;
  lighting: boolean;
  restrooms: boolean;
  restaurants: boolean;
  water: boolean;
  evCharging: boolean;
  emergencyAssistance: boolean;
}

export interface ParkingPricing {
  hourly: number;
  daily: number;
  overnight: number;
  commercialSurcharge: number;
}

export interface ParkingReview {
  id: string;
  author: string;
  role: string;
  rating: number;
  date: string;
  comment: string;
}

export type SlotStatus = 'available' | 'occupied' | 'reserved';

export interface ParkingSlotItem {
  id: string;
  label: string;
  vehicleType: VehicleType;
  status: SlotStatus;
  covered?: boolean;
  evReady?: boolean;
}

export interface ParkingListing {
  id: string;
  name: string;
  city: 'Bengaluru' | 'Hyderabad' | 'Tirupati' | 'Chennai' | string;
  highway: string;
  address: string;
  coordinates: { lat: number; lng: number };
  ownerId: string;
  ownerName: string;
  contactPhone: string;
  contactEmail: string;
  description: string;
  dimensions: string;
  vehicleTypes: VehicleType[];
  capacityByType: Record<VehicleType, number>;
  totalCapacity: number;
  availableSpaces: number;
  pricing: ParkingPricing;
  operatingDays: string[];
  operatingHours: string;
  temporaryUnavailable: boolean;
  facilities: FacilityFlags;
  images: string[];
  rating: number;
  reviewCount: number;
  reviews: ParkingReview[];
  approvalStatus: 'approved' | 'pending' | 'rejected';
  reported?: boolean;
  reportReason?: string;
  cancellationPolicy: string;
  isSampleData: boolean;
  createdAt: string;
}

export type BookingStatus =
  | 'confirmed'
  | 'pending'
  | 'cancelled'
  | 'rejected'
  | 'completed';

export interface Booking {
  id: string;
  parkingId: string;
  parkingName: string;
  parkingCity: string;
  parkingHighway: string;
  ownerId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  vehicleType: VehicleType;
  vehicleNumber: string;
  slotLabels: string[];
  quantity: number;
  arrivalTime: string;
  departureTime: string;
  durationHours: number;
  pricePerUnit: number;
  subtotal: number;
  serviceFee: number;
  gst: number;
  totalAmount: number;
  status: BookingStatus;
  paymentMode: string;
  paymentStatus: 'demo-paid' | 'refunded' | 'pending';
  isFleetBooking?: boolean;
  createdAt: string;
}

export interface FleetVehicle {
  id: string;
  ownerId: string;
  registrationNumber: string;
  type: VehicleType;
  makeModel: string;
  capacityTonsOrSeats: string;
  driverName: string;
  driverPhone: string;
  status: 'active' | 'parked' | 'maintenance';
  lastHub?: string;
}

export type HighwayServiceCategory =
  | 'restaurant'
  | 'food_court'
  | 'petrol_station'
  | 'ev_charging'
  | 'restroom'
  | 'hotel'
  | 'rest_area'
  | 'repair'
  | 'emergency'
  | 'truck_parking';

export interface HighwayServiceItem {
  id: string;
  name: string;
  category: HighwayServiceCategory;
  city: string;
  highway: string;
  address: string;
  coordinates: { lat: number; lng: number };
  rating: number;
  openHours: string;
  phone?: string;
  amenities: string[];
  source: 'sample' | 'google_places';
  googleMapsUri?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'booking' | 'approval' | 'availability' | 'alert' | 'fleet';
  timestamp: string;
  read: boolean;
  targetPage?: PageId;
}

export interface SearchPrefill {
  query: string;
  vehicleType: VehicleType | 'all';
  arrival: string;
  departure: string;
}

export interface PlatformSettings {
  serviceFeePercent: number;
  gstPercent: number;
  autoApproveVerifiedOwners: boolean;
  defaultCancellationHours: number;
  maintenanceBanner: boolean;
}

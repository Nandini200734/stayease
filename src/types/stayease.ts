export type UserRole = 'admin' | 'receptionist' | 'staff' | 'customer';

export type RoomCategory = 'Standard' | 'Deluxe' | 'Executive' | 'Suite' | 'Premium';
export type BedType = 'Single' | 'Double' | 'Queen' | 'King';
export type RoomView = 'Garden' | 'City' | 'Pool' | 'Courtyard';
export type NoiseLevel = 'Quiet' | 'Moderate' | 'Lively';
export type LightingProfile = 'Bright' | 'Warm' | 'Dim';
export type AcProfile = 'Cool' | 'Moderate' | 'Warm';
export type RoomStatus = 'Available' | 'Occupied' | 'Reserved' | 'Maintenance' | 'Cleaning';

export type BookingStatus = 'Pending' | 'Confirmed' | 'Checked In' | 'Checked Out' | 'Cancelled';
export type ServiceCategory =
  | 'Drinking Water'
  | 'Extra Towels'
  | 'Housekeeping'
  | 'Room Cleaning'
  | 'Food & Beverages'
  | 'Maintenance Assistance'
  | 'Extra Pillows'
  | 'Toiletries'
  | 'Laundry Service'
  | 'Other Special Request';
export type PriorityLevel = 'Low' | 'Normal' | 'High' | 'Urgent';
export type ServiceStatus = 'Submitted' | 'Accepted' | 'Assigned' | 'In Progress' | 'Completed' | 'Cancelled';

export type LostFoundCategory =
  | 'Electronics'
  | 'Watches'
  | 'Jewellery'
  | 'Bags'
  | 'Clothing'
  | 'Documents'
  | 'Wallets'
  | 'Accessories'
  | 'Other';
export type FoundItemStatus = 'In Storage' | 'Possible Match' | 'Claimed' | 'Recovered';
export type ClaimStatus =
  | 'Report Submitted'
  | 'Possible Match Found'
  | 'Verification Pending'
  | 'Approved'
  | 'Recovered'
  | 'Rejected';

export type StaffDepartment = 'Reception' | 'Housekeeping' | 'Maintenance' | 'Restaurant' | 'Management';
export type HousekeepingStatus = 'Pending' | 'Assigned' | 'In Progress' | 'Cleaned' | 'Inspected' | 'Ready';
export type PaymentStatus = 'Paid' | 'Pending' | 'Failed' | 'Refunded';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  department?: StaffDepartment;
  address?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface Room {
  id: string;
  roomNumber: string;
  category: RoomCategory;
  pricePerNight: number;
  floor: number;
  bedType: BedType;
  maxOccupancy: number;
  view: RoomView;
  noiseLevel: NoiseLevel;
  lighting: LightingProfile;
  acProfile: AcProfile;
  facilities: string[];
  description: string;
  imageUrl: string;
  status: RoomStatus;
  updatedAt?: string;
}

export interface Booking {
  id: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  roomId: string;
  roomNumber: string;
  roomCategory: RoomCategory;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  guests: number;
  nights: number;
  totalPrice: number;
  status: BookingStatus;
  notes?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerRecord {
  id: string;
  customerCode: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  totalStays: number;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  staffCode: string;
  fullName: string;
  email: string;
  phone: string;
  department: StaffDepartment;
  roleTitle: string;
  assignedTasks: number;
  completedTasks: number;
  active: boolean;
  createdAt: string;
}

export interface RoomRating {
  id: string;
  roomId: string;
  roomNumber: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  cleanliness: number;
  bedComfort: number;
  noiseLevel: number;
  lighting: number;
  ac: number;
  bathroom: number;
  roomView: number;
  overall: number;
  comment: string;
  verified: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface ComfortPreference {
  id: string;
  customerId: string;
  noise: 'Quiet' | 'Normal';
  temperature: 'Cool' | 'Moderate' | 'Warm';
  lighting: 'Bright' | 'Warm' | 'Dim';
  view: 'Garden' | 'City' | 'Pool' | 'Any';
  bedType: 'Single' | 'Double' | 'Queen' | 'King' | 'Any';
  preferredFloor: 'Any' | 'Low' | 'Mid' | 'High';
  cleanlinessImportance: 1 | 2 | 3 | 4 | 5;
  bedComfortImportance: 1 | 2 | 3 | 4 | 5;
  noiseSensitivity: 1 | 2 | 3 | 4 | 5;
}

export interface ComfortRecommendation {
  room: Room;
  score: number;
  ratingScoreComponent: number;
  preferenceScoreComponent: number;
  overallScoreComponent: number;
  averageRating: number | null;
  reviewCount: number;
  hasInsufficientReviews: boolean;
  matchingAttributes: string[];
  nonMatchingAttributes: string[];
  attributeAverages: {
    cleanliness: number | null;
    bedComfort: number | null;
    noiseLevel: number | null;
    lighting: number | null;
    ac: number | null;
    bathroom: number | null;
    roomView: number | null;
    overall: number | null;
  };
  reviewHighlights: string[];
  explanation: string;
}

export interface ServiceTimelineEntry {
  status: ServiceStatus;
  timestamp: string;
  note: string;
  actor: string;
}

export interface ServiceRequest {
  id: string;
  requestCode: string;
  customerId: string;
  customerName: string;
  bookingId?: string;
  roomNumber: string;
  category: ServiceCategory;
  priority: PriorityLevel;
  description: string;
  status: ServiceStatus;
  assignedStaffId?: string;
  assignedStaffName?: string;
  completionNotes?: string;
  timeline: ServiceTimelineEntry[];
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FoundItem {
  id: string;
  itemCode: string;
  name: string;
  category: LostFoundCategory;
  color: string;
  brand: string;
  location: string;
  foundDate: string;
  description: string;
  imageUrl?: string;
  loggedBy: string;
  status: FoundItemStatus;
  isDemo?: boolean;
  createdAt: string;
}

export interface LostReport {
  id: string;
  reportCode: string;
  customerId: string;
  customerName: string;
  bookingId: string;
  contactInfo: string;
  itemName: string;
  category: LostFoundCategory;
  color: string;
  brand: string;
  description: string;
  lostDate: string;
  lastLocation: string;
  imageUrl?: string;
  status: ClaimStatus;
  verificationAnswer?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface LostFoundMatch {
  id: string;
  lostReportId: string;
  foundItemId: string;
  customerId: string;
  confidence: number;
  reasoning: string;
  matchedSignals: string[];
  status: ClaimStatus;
  verificationDetails?: string;
  reviewedBy?: string;
  isAiGenerated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceLineItem {
  label: string;
  qty: number;
  unitPrice: number;
  amount: number;
}

export interface Invoice {
  id: string;
  invoiceCode: string;
  bookingId: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  roomNumber: string;
  nights: number;
  roomCharges: number;
  foodCharges: number;
  serviceCharges: number;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  lineItems: InvoiceLineItem[];
  isDemo?: boolean;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  paymentCode: string;
  invoiceId: string;
  invoiceCode: string;
  customerId: string;
  customerName: string;
  amount: number;
  method: 'Demo Card' | 'Demo UPI' | 'Demo Cash' | 'Demo Bank Transfer';
  status: PaymentStatus;
  isDemo: boolean;
  createdAt: string;
}

export interface HousekeepingTask {
  id: string;
  taskCode: string;
  roomId: string;
  roomNumber: string;
  taskType: 'Turnover Cleaning' | 'Daily Tidy' | 'Deep Clean' | 'Guest Request' | 'Inspection';
  assignedStaffId?: string;
  assignedStaffName?: string;
  priority: PriorityLevel;
  status: HousekeepingStatus;
  scheduledFor: string;
  notes: string;
  sourceRequestId?: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  recipientRole: UserRole | 'all';
  recipientUserId?: string;
  title: string;
  message: string;
  type: 'booking' | 'service' | 'lostfound' | 'housekeeping' | 'billing' | 'system';
  read: boolean;
  createdAt: string;
}

export interface StayEaseState {
  rooms: Room[];
  bookings: Booking[];
  customers: CustomerRecord[];
  staff: StaffMember[];
  roomRatings: RoomRating[];
  comfortPreferences: Record<string, ComfortPreference>;
  serviceRequests: ServiceRequest[];
  foundItems: FoundItem[];
  lostReports: LostReport[];
  lostFoundMatches: LostFoundMatch[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  housekeepingTasks: HousekeepingTask[];
  notifications: AppNotification[];
  seededAt: string;
}

export type AppView =
  | 'dashboard'
  | 'rooms'
  | 'bookings'
  | 'customers'
  | 'comfort-zone'
  | 'comfort-analytics'
  | 'silent-service'
  | 'lost-found'
  | 'staff'
  | 'housekeeping'
  | 'billing'
  | 'reports'
  | 'reviews'
  | 'checkin'
  | 'checkout'
  | 'profile'
  | 'settings';

export type UserRole = 'citizen' | 'merchant' | 'minister';

export type MerchantStatus = 'NONE' | 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface UserProfile {
  id: string;
  phone: string;
  email?: string;
  role: UserRole;
  name?: string;
  balance?: number;
  registration_complete: boolean;
  merchant_status: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  merchant_name?: string;
  merchant_type?: string;
  isLoggedIn: boolean;
  kyc_status?: 'NONE' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  id_number?: string;
  business_license?: string;
  kyb_data?: any;
  avatarUrl?: string;
  error?: string;
}

export type ViewState = 
  | 'home' 
  | 'services' 
  | 'wallet' 
  | 'profile' 
  | 'service_detail'
  | 'onboarding'
  | 'transport_hub'
  | 'city_report'
  | 'ekub'
  | 'marketplace'
  | 'merchant_application'
  | 'merchant_dashboard' 
  | 'merchant_inventory' 
  | 'merchant_qr'
  | 'minister_dashboard'
  | 'minister_analytics'
  | 'ekub_merchant_dashboard'
  | 'parking_citizen_hub'
  | 'traffic_fines'
  | 'school_fees'
  | 'wallet_funding'
  | 'transaction_history'
  | 'payment_receipt'
  | 'job_dashboard'
  | 'employer_dashboard'
  | 'delala'
  | 'delala_dashboard'
  | 'city_directory'
  | 'merchant_storefront'
  | 'restaurant_citizen_hub'
  | 'restaurant_merchant_dashboard'
  | 'restaurant_booking_detail';

export type OnboardingStage = 
  | 'WELCOME'
  | 'PHONE'
  | 'OTP'
  | 'ROLE_SELECTION'
  | 'MERCHANT_TYPE_SELECTION'
  | 'KYC_FORM'
  | 'KYC_ID_SCAN'
  | 'KYC_FACE'
  | 'KYB_FORM'
  | 'KYB_DOCS'
  | 'SUCCESS'
  | 'PENDING_APPROVAL'
  | 'COMPLETE';

export interface Transaction {
  id: string;
  userId: string;
  merchantId: string;
  amount: number;
  type: string;
  status: string;
  description?: string;
  timestamp: string;
}

export interface CityService {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  price: number;
}

export interface Journey {
  id: string;
  userId: string;
  type: 'LRT' | 'BUS';
  startStation: string;
  startTime: string;
  endStation?: string;
  endTime?: string;
  fare?: number;
  status: 'ACTIVE' | 'COMPLETED';
}

export interface DagnaProfile {
  id: string;
  userId: string;
  rating: number;
  isVerified: boolean;
  verificationDate: string;
  totalEkubsManaged: number;
  totalPayoutsFacilitated: number;
  reputationScore: number; // 0-100
}

export interface DebtLedger {
  id: string;
  userId: string;
  ekubId: string;
  roundId: string;
  amount: number;
  type: 'CONTRIBUTION' | 'SHORTFALL_DEBT' | 'PAYOUT';
  timestamp: string;
}

export interface GuarantorVouch {
  id: string;
  roundId: string;
  guarantorId: string; // User ID of the guarantor
  winnerId: string;
  timestamp: string;
  status: 'PENDING' | 'SIGNED' | 'REJECTED';
}

export interface EscrowVault {
  id: string;
  ekubId: string;
  roundId: string;
  amount: number;
  status: 'LOCKED' | 'RELEASED' | 'DISPUTED';
  winnerId: string;
  signatures: string[]; // Array of user IDs (Guarantors + Dagna)
  releaseDate?: string;
}

export interface EkubMember {
  id: string;
  userId: string;
  ekubId: string;
  name: string;
  avatarUrl?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  joinedAt: string;
  kycScore: number;
  hasWon: boolean;
  totalContributed: number;
  contributionStatus?: 'PENDING' | 'PAID';
}

export interface EkubRound {
  id: string;
  ekubId: string;
  roundNumber: number;
  winnerId: string | null;
  payoutDate: string;
  status: 'OPEN' | 'DRAWING' | 'VOUCHING' | 'PAYING' | 'COMPLETED';
  totalCollected: number;
  targetAmount: number;
  escrowReleased: boolean;
  guarantors: string[]; // User IDs of members who vouched
  drawTimestamp?: string;
}

export interface Ekub {
  id: string;
  name: string;
  description?: string;
  creatorId: string;
  contributionAmount: number;
  frequency: 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
  maxMembers: number;
  memberCount: number;
  currentRoundNumber: number;
  status: 'FORMING' | 'ACTIVE' | 'COMPLETED';
  escrowBalance: number;
  nextPayoutDate: string | null;
  members: EkubMember[];
  rounds: EkubRound[];
  rules: {
    minKycScore?: number;
    guarantorsRequired: number;
    autoDraw: boolean;
  };
  createdAt: string;
}

export interface Product {
  id: string;
  merchantId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  stock: number;
  sellerName?: string;
  sellerLocation?: string;
}

export interface ParkingSession {
  id: string;
  userId: string;
  spotId: string;
  spotName: string;
  startTime: string;
  endTime?: string;
  pricePerHour: number;
  duration?: string;
  totalCost?: number;
  status: 'ACTIVE' | 'COMPLETED';
}

export interface ParkingSpot {
  id: string;
  lotId: string;
  spotNumber: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'OUT_OF_SERVICE';
  occupiedBy: string | null; // userId
  checkInTime: string | null;
}

export interface ParkingLot {
  id: string;
  merchantId: string;
  name: string;
  address: string;
  capacity: number;
  totalSpots: number;
  availableSpots: number;
  baseRate: number;
  additionalRate: number;
  dailyMax: number;
  createdAt: string;
  spots: ParkingSpot[];
}

export interface Order {
  id: string;
  buyerId: string;
  productId: string;
  product: Product;
  quantity: number;
  totalAmount: number;
  status: 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'COMPLETED' | 'DISPUTED' | 'CANCELLED';
  escrowStatus: 'FUNDED' | 'RELEASED' | 'REFUNDED' | 'DISPUTED';
  createdAt: string;
  trackingNumber?: string;
  confirmationCode?: string;
  disputeReason?: string;
  shippingAddress?: string;
}

export interface TrafficFine {
  id: string;
  plateNumber: string;
  noticeNumber: string; // Official Addis Ababa Ticket/Notice Number
  violationType: string;
  location: string;
  amount: number;
  date: string;
  status: 'UNPAID' | 'PAID' | 'OVERDUE';
  officerId?: string;
  evidenceUrl?: string;
}

export interface Student {
  id: string;
  name: string;
  schoolName: string;
  grade: string;
  parentPhone: string;
  paymentCode?: string; // Unique code for bank/mobile money payments
}

export interface SchoolFee {
  id: string;
  studentId: string;
  feeType: 'TUITION' | 'REGISTRATION' | 'UNIFORM' | 'TRANSPORT' | 'LAB' | 'LIBRARY' | 'BOOK' | 'EXTRACURRICULAR' | 'OTHER';
  amount: number;
  dueDate: string;
  status: 'UNPAID' | 'PAID' | 'PARTIAL';
  academicYear: string;
  term: string;
  invoiceNumber?: string;
}

// --- DELUKA SYSTEM TYPES ---

export interface DelalaProfile {
  userId: string;
  tier: 'NEIGHBORHOOD' | 'CORPORATE';
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  officeLocation?: string;
  depositAmount: number;
  createdAt: string;
  user?: {
    name: string;
    merchant_name?: string;
  };
}

export interface DelalaListing {
  id: string;
  delalaId: string;
  title: string;
  description?: string;
  category: 'HOUSE_RENT' | 'HOUSE_SALE' | 'CAR_RENT' | 'CAR_SALE' | 'FURNITURE' | 'OTHER';
  price: number;
  isNegotiable: boolean;
  images: string[];
  location?: string;
  status: 'ACTIVE' | 'SOLD' | 'RENTED' | 'INACTIVE';
  createdAt: string;
  delala?: DelalaProfile;
}

export interface SourcingRequest {
  id: string;
  citizenId: string;
  category: string;
  description: string;
  budgetMin?: number;
  budgetMax?: number;
  location?: string;
  status: 'OPEN' | 'FULFILLED' | 'CANCELLED';
  createdAt: string;
  citizen?: {
    name: string;
  };
}

export interface DelalaCommission {
  id: string;
  listingId?: string;
  requestId?: string;
  citizenId: string;
  delalaId: string;
  amount: number;
  status: 'HELD_IN_ESCROW' | 'RELEASED' | 'REFUNDED' | 'DISPUTED';
  createdAt: string;
}

// --- RESTAURANT & CAFE TYPES ---

export interface Restaurant {
  id: string;
  merchantId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  category: string; // e.g., 'Traditional', 'Cafe', 'Italian'
  location?: string;
  rating: number;
  isVerified: boolean;
  createdAt: string;
}

export type TableStatus = 'AVAILABLE' | 'BOOKED' | 'OCCUPIED';

export interface RestaurantTable {
  id: string;
  restaurantId: string;
  tableNumber: string;
  capacity: number;
  status: TableStatus;
  positionX?: number; // For visual layout
  positionY?: number;
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

export interface RestaurantBooking {
  id: string;
  userId: string;
  restaurantId: string;
  tableId: string;
  bookingTime: string;
  guestCount: number;
  status: BookingStatus;
  createdAt: string;
  user?: {
    name: string;
    phone: string;
  };
  table?: RestaurantTable;
}

export type RestaurantOrderStatus = 'PENDING' | 'PREPARING' | 'READY' | 'DELIVERED' | 'PAID';

export interface RestaurantOrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface RestaurantOrder {
  id: string;
  bookingId?: string;
  userId: string;
  restaurantId: string;
  items: RestaurantOrderItem[];
  totalPrice: number;
  status: RestaurantOrderStatus;
  createdAt: string;
  tableNumber?: string;
}

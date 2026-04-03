
export type TourismType = 'heritage' | 'hill_station' | 'religious' | 'beach' | 'wildlife' | 'metro' | 'desert' | 'cultural' | 'adventure' | 'nature' | 'other';
export type DestinationCategory = 'Domestic' | 'International';

export interface Destination {
  id: string;
  name: string;
  country: string;
  state?: string;
  currency: string;
  timezone: string;
  latitude: number;
  longitude: number;
  description?: string;
  tourism_type?: TourismType;
  category: DestinationCategory;
  isActive: boolean;
  imageUrl?: string;
  image_upload?: string;
  createdBy?: string;
}

export type City = Destination;

export interface TourismActivity {
  id: number;
  city_id: number;
  activity_name: string;
  description?: string;
  price: number;
  duration_hours: number;
  category: 'sightseeing' | 'activity' | 'excursion' | 'heritage' | 'adventure' | 'temple' | 'nature' | 'city_tour' | 'museum' | 'other';
  image_url?: string;
  image_upload?: string;
}

export interface TourismTransfer {
  id: number;
  city_id: number;
  transfer_name: string;
  vehicle_type: 'Sedan' | 'SUV' | 'Innova' | 'Tempo Traveller' | 'Other';
  transfer_type: 'arrival' | 'departure' | 'local' | 'intercity' | 'other';
  price: number;
  description?: string;
  image_url?: string;
}

export interface SightseeingPoint {
  id: number;
  city_id: number;
  name: string;
  description: string;
  image_url?: string;
  best_time_to_visit?: string;
  entry_fee?: string;
}

export interface CabType {
  id: number;
  name: string;
  per_km_rate: number;
  base_price: number;
  driver_allowance: number;
}

export interface RouteBreakdown {
  from_city_id: number;
  from_city_name: string;
  to_city_id: number;
  to_city_name: string;
  distance_km: number;
}

export interface RouteCalculationResult {
  total_distance_km: number;
  breakdown: RouteBreakdown[];
}

export interface CabPriceResult {
  cab_type: string;
  distance_km: number;
  rate_per_km: number;
  base_price: number;
  driver_allowance: number;
  total_price: number;
}

export enum UserRole {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF',
  AGENT = 'AGENT',
  OPERATOR = 'OPERATOR',
  HOTEL_PARTNER = 'HOTEL_PARTNER'
}

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'BLOCKED' | 'PENDING_VERIFICATION';

export interface AgentBranding {
  agencyName?: string;
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  contactPhone?: string;
  contactEmail?: string;
  website?: string;
  officeAddress?: string;
  defaultMarkup?: number;
  whatsappNumber?: string;
}

export interface BankDetails {
  currency: string;
  accountName?: string;
  accountNumber?: string;
  bankName?: string;
  branchName?: string;
  ifscCode?: string;
  swiftCode?: string;
}

export type Permission =
  | 'MANAGE_DESTINATIONS' | 'MANAGE_HOTELS' | 'MANAGE_SIGHTSEEING' | 'MANAGE_TRANSFERS'
  | 'MANAGE_PACKAGES' | 'MANAGE_VISA' | 'APPROVE_INVENTORY' | 'MANAGE_BOOKINGS'
  | 'MANAGE_CONTRACTS' | 'VIEW_GST_REPORTS' | 'VIEW_FINANCE_REPORTS' | 'VIEW_PAYMENTS'
  | 'ASSIGN_OPERATOR' | 'APPROVE_CANCELLATION' | 'MANAGE_COMPANIES' | 'VIEW_AUDIT_LOGS'
  | 'MANAGE_VISITING_CARDS' | 'EXPORT_ACCOUNTING' | 'DOWNLOAD_VISITING_CARDS';

export interface User {
  id: string;
  uniqueId?: string;
  name: string;
  email: string;
  password?: string; // Optional for edit forms
  role: UserRole;
  companyName?: string;
  phone?: string;
  city?: string;
  state?: string;
  isVerified: boolean;
  status?: UserStatus;
  joinedAt?: string;
  updatedAt?: string;
  dashboardRoute?: string;

  // Agent specific
  agentBranding?: AgentBranding;
  creditLimit?: number;
  walletBalance?: number;
  customDomain?: string;
  logoUrl?: string;

  // Operator specific
  assignedDestinations?: string[];

  // Staff specific
  permissions?: Permission[];

  // Partner specific
  partnerType?: 'HOTEL' | 'TRANSPORT';
  linkedInventoryIds?: string[];
  bankDetails?: BankDetails;
}

export interface Lead {
  id: string;
  name: string;
  mobile: string;
  email: string;
  source: 'whatsapp' | 'email' | 'bulk_import' | 'satte_import';
  interest: string;
  status: 'New' | 'Interested' | 'Follow-up' | 'Converted';
  assigned_agent_id?: string | null;
  createdAt: any;
  updatedAt: any;
}

export interface Vehicle {
  id: string;
  name: string;
  paxCapacity: number;
  luggageCapacity: number;
  chargePerKm: number;
  minKmPerDay: number;
  driverAllowance: number;
  nightCharges: number;
  extraKmCharge: number;
  isActive: boolean;
}

export type ItineraryCategory = 'DOMESTIC' | 'INTERNATIONAL';
export type DomesticType = 'ONE_CITY' | 'ROUND_TRIP' | 'MULTI_CITY';

export interface ItineraryService {
  id: string;
  inventory_id?: string;
  type: 'HOTEL' | 'ACTIVITY' | 'TRANSFER' | 'CUSTOM' | 'OTHER' | 'VISA' | 'PACKAGE';
  name: string;
  cost: number;
  price: number;
  currency: string;
  quantity: number;
  duration_nights?: number;
  number_of_rooms?: number;
  isRef?: boolean;
  meta?: any;
  description?: string;
}

export interface ItineraryItem {
  day: number;
  title: string;
  description: string;
  cityId?: string;
  inclusions?: string[];
  services?: ItineraryService[];
  imageUrl?: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  timestamp: string;
  isSystem: boolean;
}

export interface OperationalDetails {
  tripManagerName?: string;
  tripManagerPhone?: string;
  driverName?: string;
  driverPhone?: string;
  vehicleModel?: string;
  vehicleNumber?: string;
  whatsappGroupLink?: string;
  paymentStatus?: 'PENDING' | 'PARTIAL' | 'CLEARED';
  paymentNotes?: string;
  otherNotes?: string;
}

export interface QuickQuoteInputs {
  hotelCategory: string; // '3 Star' | '4 Star' ...
  mealPlan: string;
  transfersIncluded: boolean;
  sightseeingIntensity: 'None' | 'Standard' | 'Premium';
  rooms: number;
}

export interface CityVisit {
  id: string;
  cityId: string;
  cityName: string;
  nights: number;
}

export interface Traveler {
  title: string;
  firstName: string;
  lastName: string;
  type: 'ADULT' | 'CHILD' | 'INFANT';
  passportNo?: string;
  phone?: string;
}

export interface Quote {
  id: string;
  uniqueRefNo: string;
  version: number;
  isLocked: boolean;
  destination: string;
  travelDate: string;
  paxCount: number;
  leadGuestName?: string;
  childCount?: number;
  childAges?: number[];

  serviceDetails: string;
  itinerary: ItineraryItem[];

  currency: string;
  price: number; // Net Cost for B2B
  cost?: number; // Raw Supplier Cost
  sellingPrice?: number; // Client Price
  markup?: number; // Deprecated, calculated

  agentId: string;
  agentName: string;
  staffId?: string | null;
  staffName?: string | null;
  operatorId?: string | null;
  operatorName?: string | null;

  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'CONFIRMED' | 'BOOKED' | 'CANCELLED' | 'ESTIMATE';
  messages: Message[];
  publicNote?: string;

  // Operator Assignment
  operatorStatus?: 'ASSIGNED' | 'PENDING' | 'ACCEPTED' | 'DECLINED';
  operatorDeclineReason?: string;
  operatorPrice?: number; // Fixed price override
  netCostVisibleToOperator?: boolean;

  operationalDetails?: OperationalDetails;
  quickQuoteInputs?: QuickQuoteInputs;
  type?: 'QUICK' | 'DETAILED';
  cityVisits?: CityVisit[];

  createdAt?: string;
  updatedAt?: string;
  travelers?: Traveler[];
}

// Destination interface moved to top

export type InventoryStatus = 'APPROVED' | 'PENDING_APPROVAL' | 'REJECTED' | 'DRAFT';

export interface Hotel {
  id: string;
  name: string;
  destinationId: string;
  category: '3 Star' | '4 Star' | '5 Star' | 'Luxury';
  roomType: string;
  mealPlan: 'RO' | 'BB' | 'HB' | 'FB' | 'AI';
  costPrice: number;
  costType: 'Per Room' | 'Per Person';
  currency: string;
  season: 'Peak' | 'Off-Peak' | 'Shoulder' | 'All Year';
  validFrom: string;
  validTo: string;
  isActive: boolean;
  description?: string;
  imageUrl?: string;
  address?: string;
  contactPhone?: string;
  email?: string;
  website?: string;
  notes?: string;

  // Inventory fields
  type?: 'HOTEL';
  operatorId?: string;
  operatorName?: string;
  status?: InventoryStatus;
  version?: number;
  isCurrent?: boolean;
  productId?: string;
  createdAt?: string;
}

export interface ActivityTransferOptions {
  sic: { enabled: boolean; costPerPerson: number; };
  pvt: { enabled: boolean; costPerVehicle: number; vehicleCapacity: number; };
}

export interface Activity {
  id: string;
  activityName: string;
  name?: string; // Unified
  destinationId: string;
  activityType: 'Sightseeing' | 'Activity' | 'Excursion' | 'Other';
  costAdult: number;
  costChild: number;
  costPrice?: number; // Unified
  currency: string;
  ticketIncluded: boolean;
  transferIncluded: boolean;
  isActive: boolean;
  description?: string;
  notes?: string;
  duration?: string;
  startTime?: string;
  imageUrl?: string;
  season: 'Peak' | 'Off-Peak' | 'Shoulder' | 'All Year';
  validFrom: string;
  validTo: string;
  transferOptions?: ActivityTransferOptions;

  // Inventory fields
  type?: 'ACTIVITY';
  operatorId?: string;
  operatorName?: string;
  status?: InventoryStatus;
  version?: number;
  isCurrent?: boolean;
  productId?: string;
  createdAt?: string;
}

export interface Transfer {
  id: string;
  transferName: string;
  name?: string; // Unified
  destinationId: string;
  transferType: 'PVT' | 'SIC' | 'Arrival' | 'Departure' | 'Local' | 'Intercity' | 'Other';
  vehicleType: string;
  maxPassengers: number;
  luggageCapacity: number;
  costPrice: number;
  currency: string;
  costBasis: 'Per Vehicle' | 'Per Person';
  nightSurcharge: number;
  isActive: boolean;
  description?: string;
  notes?: string;
  meetingPoint?: string;
  imageUrl?: string;
  season: 'Peak' | 'Off-Peak' | 'Shoulder' | 'All Year';
  validFrom: string;
  validTo: string;

  // Inventory fields
  type?: 'TRANSFER';
  operatorId?: string;
  operatorName?: string;
  status?: InventoryStatus;
  version?: number;
  isCurrent?: boolean;
  productId?: string;
  createdAt?: string;
  createdBy?: string;
}

export interface Visa {
  id: string;
  country: string;
  visaType: string;
  processingTime: string;
  cost: number;
  validity: string;
  entryType: 'Single' | 'Double' | 'Multiple';
  documentsRequired: string[];
  isActive: boolean;
  description?: string;
  createdBy?: string;
}

export interface PackagePricingTiers {
  solo: number;
  twin: number;
  quad: number;
  six: number;
  childWithBed: number;
  childNoBed: number;
}

export interface FixedPackage {
  id: string;
  packageName: string;
  name?: string; // Unified
  destinationId: string;
  category: string;
  nights: number;
  basePax: number;
  fixedPrice: number;
  costPrice?: number; // Unified
  inclusions: string[];
  exclusions: string[];
  validDates: string[];
  dateType?: 'SPECIFIC' | 'RANGE' | 'DAILY';
  validFrom?: string | null;
  validTo?: string | null;
  isActive: boolean;
  description?: string;
  imageUrl?: string;
  hotelDetails?: string;
  notes?: string;
  itinerary?: ItineraryItem[];
  pricingTiers?: PackagePricingTiers;

  // Inventory fields
  type?: 'PACKAGE';
  currency?: string;
  operatorId?: string;
  operatorName?: string;
  status?: InventoryStatus;
  version?: number;
  isCurrent?: boolean;
  productId?: string;
  createdAt?: string;
  createdBy?: string; // Legacy
}

export interface PricingRule {
  id: string;
  name: string;
  markupType: 'Percentage' | 'Fixed';
  companyMarkup: number;
  agentMarkup: number;
  gstPercentage: number;
  roundOff: 'Nearest 1' | 'Nearest 10' | 'Nearest 100' | 'None';
  isActive: boolean;
  wizardSettings?: {
    hotelRates: Record<string, number>;
    vehicleRates: Record<string, { perKm: number; driverAllowance: number }>;
    tollParkingPerDay: number;
    defaultGuideFee: number;
  };
}

export interface PricingInput {
  targetCurrency: string;
  travelers: { adults: number; children: number; infants: number; };
  hotel: { nights: number; cost: number; costType: 'Per Room' | 'Per Person'; rooms: number; currency: string; };
  transfers: { cost: number; costBasis: 'Per Vehicle' | 'Per Person'; quantity: number; currency: string; }[];
  activities: { costAdult: number; costChild: number; currency: string; }[];
  visa: { costPerPerson: number; enabled: boolean; currency: string; };
  rules: PricingRule;
}

export interface PricingBreakdown {
  supplierCost: number;
  companyMarkupValue: number;
  platformNetCost: number;
  agentMarkupValue: number;
  subtotal: number;
  gstAmount: number;
  finalPrice: number;
  perPersonPrice: number;
  netCost?: number; // Alias for platformNetCost
}

export interface TemplateServiceSlot {
  type: 'ACTIVITY' | 'TRANSFER';
  category?: string;
  keywords?: string[];
  isArrival?: boolean;
  isDeparture?: boolean;
  timeSlot?: 'Morning' | 'Afternoon' | 'Evening';
}

export interface TemplateDay {
  day: number;
  title: string;
  description: string;
  slots: TemplateServiceSlot[];
}

export interface ItineraryTemplate {
  id: string;
  name: string;
  destinationKeyword: string;
  nights: number;
  tags?: string[];
  days: TemplateDay[];
}

export interface QuickQuoteTemplate {
  id: string;
  name: string;
  description: string;
  destination: string;
  nights: number;
  defaultPax: { adults: number, children: number };
  inputs: QuickQuoteInputs;
  tags: string[];
  isSystem: boolean;
  createdBy: string;
  createdAt: string;
  basePriceEstimate?: number;
}

export interface AgentFavoriteTemplate {
  id: string;
  templateName: string;
  note: string;
  destinationName: string;
  nights: number;
  createdAt: string;
  agentId: string;
  itinerary: ItineraryItem[];
}

export interface SystemNotification {
  id: string;
  recipientId?: string;
  title: string;
  content: string;
  type: 'URGENT' | 'MEETING' | 'PROMO' | 'INFO' | 'BOOKING' | 'PAYMENT' | 'ALERT' | 'SUCCESS' | 'WARNING';
  link?: string;
  isRead?: boolean;
  isActive?: boolean;
  createdAt: string;
}

export interface UserNotification {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  type: 'BOOKING' | 'PAYMENT' | 'ALERT' | 'SUCCESS' | 'WARNING' | 'INFO';
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface TravelerInfo {
  adults: number;
  children: number;
  infants: number;
}

export type BookingStatus = 'REQUESTED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED_NO_REFUND' | 'CANCELLED_WITH_REFUND' | 'ON_HOLD' | 'REJECTED' | 'DRAFT' | 'CANCELLATION_REQUESTED';
export type PaymentStatus = 'PENDING' | 'PAID_IN_FULL' | 'ADVANCE_PAID' | 'PARTIALLY_PAID' | 'OVERDUE';
export type PaymentMode = 'BANK_TRANSFER' | 'UPI' | 'CASH' | 'ONLINE' | 'CREDIT_LIMIT' | 'WALLET';

export interface PaymentEntry {
  id: string;
  type: 'ADVANCE' | 'FULL' | 'BALANCE' | 'REFUND';
  amount: number;
  date: string;
  mode: PaymentMode;
  reference: string;
  receiptNumber?: string;
  recordedBy: string;
  companyId?: string;
  verificationStatus?: 'VERIFIED' | 'FAILED_VERIFY' | 'PENDING';
  source?: 'WEBHOOK' | 'MANUAL' | 'SYSTEM';
}

export interface DriverDetails {
  name: string;
  phone: string;
  vehicleModel: string;
  vehicleNumber: string;
}

export type CancellationType = 'FREE' | 'PARTIAL' | 'NON_REFUNDABLE';

export interface CancellationDetails {
  requestedBy: string;
  requestedAt: string;
  reason: string;
  refundStatus: 'PENDING' | 'PROCESSED' | 'REJECTED';
  type?: CancellationType;
  penaltyAmount?: number;
  refundAmount?: number;
  adminNote?: string;
}

export interface BookingOpsDetails {
  driverName?: string;
  driverPhone?: string;
  vehicleModel?: string;
  vehicleNumber?: string;
  otherNotes?: string;
  tripManagerName?: string;
  tripManagerPhone?: string;
  whatsappGroupLink?: string;
  paymentStatus?: 'PENDING' | 'PARTIAL' | 'CLEARED';
  paymentNotes?: string;
}

export interface Booking {
  id: string;
  quoteId: string;
  uniqueRefNo: string;
  status: BookingStatus;

  destination: string;
  travelDate: string;
  paxCount: number;
  travelers: Traveler[];

  itinerary: ItineraryItem[];
  serviceDetails?: string;

  netCost: number; // Cost to Agent
  sellingPrice: number; // Client Price
  currency: string;

  paymentStatus: PaymentStatus;
  totalAmount: number; // = netCost
  advanceAmount: number;
  paidAmount: number;
  balanceAmount: number;
  payments: PaymentEntry[];

  agentId: string;
  agentName: string;
  staffId?: string | null;
  operatorId?: string | null;
  operatorName?: string | null;
  companyId?: string;

  publicNote?: string;
  comments: Message[];

  createdAt: string;
  updatedAt: string;

  driverDetails?: DriverDetails;

  // Operator Workflow
  operatorStatus?: 'ASSIGNED' | 'PENDING' | 'ACCEPTED' | 'DECLINED';
  operatorAssignedBy?: string;
  operatorAssignedAt?: string;
  operatorInstruction?: string;
  operatorPrice?: number; // Fixed cost override
  netCostVisibleToOperator?: boolean;
  operatorDeclineReason?: string;

  cancellation?: CancellationDetails;
  opsDetails?: BookingOpsDetails;
}

export interface GSTRecord {
  id: string;
  bookingId: string;
  bookingRef: string;
  invoiceNumber: string;
  invoiceDate: string;
  taxableAmount: number;
  gstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalGst: number;
  totalInvoiceAmount: number;
  customerName: string;
  companyId: string;
  status: 'ACTIVE' | 'CANCELLED' | 'REFUNDED';
  creditNoteId?: string;
}

export interface GSTCreditNote {
  id: string;
  originalInvoiceId: string;
  creditNoteNumber: string;
  issuedDate: string;
  reason: string;
  refundTaxableAmount: number;
  refundGstAmount: number;
  totalRefundAmount: number;
  companyId: string;
}

export interface CompanyProfile {
  id: string;
  companyName: string;
  brandName: string;
  gstin: string;
  email: string;
  phone: string;
  address: string;
  stateCode: string;
  gstRate: number;
  gstType: 'CGST_SGST' | 'IGST';
  invoicePrefix: string;
  nextInvoiceNumber: number;
  receiptPrefix: string;
  nextReceiptNumber: number;
  creditNotePrefix: string;
  nextCreditNoteNumber: number;
  isActive: boolean;
}

export interface LedgerEntry {
  entryId: string;
  date: string;
  voucherType: 'SALES' | 'RECEIPT' | 'CREDIT_NOTE';
  voucherNumber: string;
  ledgerDebit: string;
  ledgerCredit: string;
  amount: number;
  narration: string;
  bookingId?: string;
  companyId?: string;
  gstComponent?: { type: 'CGST' | 'SGST' | 'IGST', amount: number };
}

export type EntityType = 'BOOKING' | 'PAYMENT' | 'QUOTE' | 'USER' | 'PERMISSION' | 'OPERATOR_ASSIGNMENT' | 'CANCELLATION' | 'INVENTORY_APPROVAL' | 'CONTRACT' | 'ACCOUNTING_EXPORT' | 'EMAIL' | 'GST_INVOICE';

export interface AuditLog {
  id: string;
  entityType: EntityType;
  entityId: string;
  action: string;
  performedByRole?: string;
  performedById?: string;
  performedByName: string;
  description: string;
  previousValue?: any;
  newValue?: any;
  timestamp: string;
}

export interface ExportLog {
  id: string;
  userId: string;
  type: string;
  date: string;
}

export interface PLSummary {
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  netMarginPercent: number;
  totalBookings: number;
  refundedRevenue: number;
}

export interface PLTransaction {
  id: string;
  date: string;
  referenceRef: string;
  agentName: string;
  income: number;
  cogs: number;
  grossProfit: number;
  status: string;
  type: 'INVOICE' | 'CREDIT_NOTE';
}

export interface CurrencyConfig {
  code: string;
  name: string;
  symbol: string;
  rate: number;
  isBase: boolean;
  isActive: boolean;
}

export interface OperatorInventoryItem {
  id: string;
  productId: string; // Group ID for versions
  version: number;
  isCurrent: boolean;
  operatorId: string;
  operatorName: string;
  type: 'HOTEL' | 'ACTIVITY' | 'TRANSFER' | 'PACKAGE';
  name: string;
  destinationId: string;
  description: string;
  currency: string;
  costPrice: number;
  status: InventoryStatus;
  createdAt: string;
  isActive: boolean;

  // Optional Fields per type
  costAdult?: number;
  costChild?: number;
  nights?: number;
  roomType?: string;
  mealPlan?: string;
  vehicleType?: string;
  maxPassengers?: number;
  luggageCapacity?: number;
  activityType?: string;
  validFrom?: string | null;
  validTo?: string | null;
  imageUrl?: string;
  inclusions?: string[];
  exclusions?: string[];
  validDates?: string[];
  dateType?: 'SPECIFIC' | 'RANGE' | 'DAILY';
  category?: string;
  hotelName?: string; // For packages
  notes?: string;
  itinerary?: ItineraryItem[];
  pricingTiers?: PackagePricingTiers;
  transferOptions?: ActivityTransferOptions;
  rejectionReason?: string;
  approvedBy?: string;
  approvedAt?: string;
}

export type ContractStatus = 'ACTIVE' | 'PENDING_APPROVAL' | 'REJECTED' | 'EXPIRED' | 'SUSPENDED' | 'DRAFT';

export interface SupplierContract {
  id: string;
  contractCode: string;
  supplierId: string;
  supplierName: string;
  status: ContractStatus;
  contractType: 'HOTEL' | 'TRANSFER' | 'ACTIVITY' | 'MULTIPLE';
  validFrom: string;
  validTo: string;
  pricingModel: 'NET' | 'COMMISSION' | 'RATE_CARD';
  commissionPercentage?: number;
  taxInclusive: boolean;
  cancellationPolicy: string;
  paymentTerms: string;
  applicableCities: string[];
  blackoutDates: string[];
  documents?: string[]; // URLs
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  approvedBy?: string;
  rejectionReason?: string;
}

export interface PaymentReminder {
  id: string;
  bookingId: string;
  bookingRef: string;
  type: ReminderType;
  stage: ReminderStage;
  channel: 'EMAIL' | 'WHATSAPP';
  sentAt: string;
  recipientEmail: string;
  amountDue: number;
  status: 'SENT' | 'FAILED' | 'READ';
}

export type ReminderType = 'ADVANCE' | 'BALANCE';
export type ReminderStage = 'FIRST' | 'SECOND' | 'FINAL';

export interface ReminderConfig {
  enabled: boolean;
  firstReminderDays: number;
  secondReminderDays: number;
  finalReminderDays: number;
  includeWhatsApp: boolean;
}

export type CardCategory = 'AGENTS' | 'DMC' | 'HOTEL' | 'OTHER';

export interface VisitingCardContact {
  id: string;
  createdByStaffId: string;
  createdByName: string;
  cardType: 'ONE_SIDED' | 'TWO_SIDED';
  category: CardCategory;
  frontImageUrl: string;
  backImageUrl?: string;
  name: string;
  company: string;
  mobile: string;
  email: string;
  website?: string;
  address?: string;
  designation?: string;
  notes?: string;
  services?: string;
  whatsappMessageTemplate?: string;
  emailSubjectTemplate?: string;
  emailBodyTemplate?: string;
  followUpDate?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  createdAt: string;
  updatedAt: string;
}

export interface PaymentGateway {
  name: string;
}

export interface PhysicalRoom {
  id: string;
  roomNumber: string;
  roomTypeId: string;
  roomTypeName: string;
  floor: number;
  status: 'DIRTY' | 'CLEAN' | 'INSPECTED' | 'OOO';
  assignedGuestName?: string;
}

export interface ConciergeRequest {
  id: string;
  roomId: string;
  guestName: string;
  type: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'DONE';
}

export interface HotelStats {
  occupancy: number;
  adr: number;
  revpar: number;
  arrivals: number;
  departures: number;
  inHouse: number;
}

export interface SystemAlert {
  id: string;
  type: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  actionLink?: string;
  createdAt: string;
}

export interface ExpiringRate {
  id: string;
  type: string;
  name: string;
  details: string;
  validTo: string;
  daysRemaining: number;
  supplierName: string;
}

export interface OpsStats {
  pendingInventory: number;
  pendingHotels: number;
  expiringRates: number;
  rejectedItems: number;
}

export interface GuideBookEntry {
  id: string;
  title: string;
  category: string;
  lastUpdated: string;
  targetRoles: UserRole[];
  content: string;
}

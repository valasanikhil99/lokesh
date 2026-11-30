export type ServiceId = 'ironing' | 'wash_fold' | 'dry_clean' | 'wash_iron' | 'premium';
export type GarmentId = 'shirt' | 'trousers' | 'suit' | 'saree' | 'bedsheet';
export type OrderStage = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type OrderStatus = 'Confirmed' | 'Pending' | 'Processing' | 'Pickup' | 'Completed' | 'Cancelled';

export interface ServiceCatalogItem {
  id: ServiceId;
  name: string;
  tagline: string;
  description: string;
  startingPrice: number;
  turnaround: string;
  active: boolean;
  careHighlights: string[];
}

export interface GarmentCatalogItem {
  id: GarmentId;
  name: string;
  unitLabel: string;
}

export type PricingMatrix = Record<GarmentId, Record<ServiceId, number>>;

export interface StoreSettings {
  hubName: string;
  hubAddress: string;
  hubCity: string;
  hubPhone: string;
  hubEmail: string;
  gstRate: number;
  gstin: string;
  sacCode: string;
  minOrderAmount: number;
  operatingHours: string;
  rapidoProviderConfigured: boolean;
}

export interface OrderLineItem {
  garmentId: GarmentId;
  garmentName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface RapidoDispatchRecord {
  id: string;
  orderId: string;
  pickupAddress: string;
  destinationAddress: string;
  rapidoRef: string | null;
  bookingStatus: 'Not Requested' | 'External Redirect Initiated' | 'Captain Assigned' | 'Collected' | 'Arrived at Hub' | 'Cancelled';
  captainName: string | null;
  captainVehicle: string | null;
  captainPhone: string | null;
  captainVerified: boolean;
  trackingUrl: string | null;
  estimatedRapidoFare: number;
  paidDirectlyByCustomer: boolean;
  updatedAt: string;
}

export interface LaundryPaymentRecord {
  id: string;
  orderId: string;
  customerId: string;
  method: 'UPI' | 'Card' | 'Netbanking' | 'Pay at Hub';
  subtotal: number;
  cgst: number;
  sgst: number;
  totalAmount: number;
  status: 'Paid' | 'Pending' | 'Refunded';
  transactionRef: string;
  paidAt: string;
}

export interface TransportPaymentRecord {
  id: string;
  orderId: string;
  provider: 'Rapido';
  payer: 'Customer Direct' | 'FreshDrop Subsidized';
  amount: number;
  status: 'Customer Settled' | 'Pending' | 'Hub Recorded';
  recordedAt: string;
}

export interface OrderEvent {
  id: string;
  stage: OrderStage;
  title: string;
  description: string;
  actor: 'System' | 'Customer' | 'Administrator' | 'Hub Staff';
  timestamp: string;
}

export interface OrderRecord {
  id: string;
  shortCode: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupAddress: string;
  pickupLandmark: string;
  pickupSlot: string;
  pickupDate: string;
  returnPreference: 'Customer Hub Collection' | 'Store Return Desk';
  serviceId: ServiceId;
  serviceName: string;
  items: OrderLineItem[];
  carePreferences: {
    starch: 'None' | 'Light' | 'Medium';
    packaging: 'Folded' | 'Hanger';
    stainNotes: string;
  };
  subtotal: number;
  cgst: number;
  sgst: number;
  gstAmount: number;
  totalAmount: number;
  status: OrderStatus;
  currentStage: OrderStage;
  dispatch: RapidoDispatchRecord;
  laundryPayment: LaundryPaymentRecord;
  transportPayment: TransportPaymentRecord;
  staffNotes: string[];
  events: OrderEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  street: string;
  area: string;
  landmark: string;
  pincode: string;
  isDefault: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  joinedAt: string;
  addresses: SavedAddress[];
}

export interface SupportTicket {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  orderId?: string;
  subject: string;
  message: string;
  status: 'Open' | 'In Review' | 'Resolved';
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'Administrator' | 'Hub Operator' | 'Quality Desk';
  phone: string;
  active: boolean;
}

export interface WeeklyRevenuePoint {
  day: string;
  revenue: number;
  orders: number;
}

export interface AdminOverviewResponse {
  kpis: {
    totalOrders: number;
    laundryRevenue: number;
    rapidoExpenses: number;
    operatingProfit: number;
    activeOrdersCount: number;
  };
  weeklyRevenue: WeeklyRevenuePoint[];
  rapidoIntegrationStatus: Array<{
    configuration: string;
    status: string;
  }>;
}

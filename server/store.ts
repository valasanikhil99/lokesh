import crypto from 'node:crypto';
import type {
  AdminOverviewResponse,
  CustomerProfile,
  GarmentCatalogItem,
  GarmentId,
  OrderEvent,
  OrderRecord,
  OrderStage,
  OrderStatus,
  PricingMatrix,
  ServiceCatalogItem,
  ServiceId,
  StaffMember,
  StoreSettings,
  SupportTicket,
} from '../src/types/freshdrop.ts';

export const STAGE_METADATA: Record<OrderStage, { title: string; defaultDesc: string }> = {
  1: { title: 'Booking Confirmed', defaultDesc: 'FreshDrop has received your order.' },
  2: { title: 'Rapido Pickup Requested', defaultDesc: 'Customer initiated external booking.' },
  3: { title: 'Captain Assigned', defaultDesc: 'Captain name, vehicle number and phone.' },
  4: { title: 'Clothes Collected', defaultDesc: 'Garments collected from customer doorstep.' },
  5: { title: 'Received at Laundry Shop', defaultDesc: 'Checked in at Korlagunta Laundry Hub.' },
  6: { title: 'Processing', defaultDesc: 'Sorting, washing, and garment care underway.' },
  7: { title: 'Ironing Completed', defaultDesc: 'Steam finishing and quality inspection complete.' },
  8: {
    title: 'Ready for Customer Collection / Store Return',
    defaultDesc: 'Packed and ready at Korlagunta Laundry Hub.',
  },
};

export const GARMENTS: GarmentCatalogItem[] = [
  { id: 'shirt', name: 'Shirt', unitLabel: 'per piece' },
  { id: 'trousers', name: 'Trousers', unitLabel: 'per piece' },
  { id: 'suit', name: 'Suit', unitLabel: 'per 2-pc set' },
  { id: 'saree', name: 'Saree', unitLabel: 'per piece' },
  { id: 'bedsheet', name: 'Bedsheet', unitLabel: 'per piece' },
];

export const INITIAL_SERVICES: ServiceCatalogItem[] = [
  {
    id: 'ironing',
    name: 'Ironing',
    tagline: 'Professional steam ironing',
    description: 'High-pressure calibrated steam pressing for crisp collars, pleats, and wrinkle-free finish.',
    startingPrice: 15,
    turnaround: '24 hrs',
    active: true,
    careHighlights: ['Temperature-calibrated soleplates', 'Collar & cuff shaping', 'Hanger or crisp fold option'],
  },
  {
    id: 'wash_fold',
    name: 'Washing & Folding',
    tagline: 'Wash, dry and neatly fold',
    description: 'Color-separated gentle wash with pH-balanced detergent, soft tumble dry, and precision folding.',
    startingPrice: 25,
    turnaround: '24–36 hrs',
    active: true,
    careHighlights: ['Color-safe bio-enzyme wash', 'RO purified water cycle', 'Moisture-sealed stack packaging'],
  },
  {
    id: 'dry_clean',
    name: 'Dry Cleaning',
    tagline: 'Specialized garment treatment',
    description: 'Hydrocarbon & gentle solvent cleaning for structured blazers, woolens, and delicate trims.',
    startingPrice: 60,
    turnaround: '48–72 hrs',
    active: true,
    careHighlights: ['Targeted spot & stain removal', 'Zero shrinkage fiber care', 'Breathable garment cover'],
  },
  {
    id: 'wash_iron',
    name: 'Wash & Iron',
    tagline: 'Complete wash and ironing',
    description: 'Our signature everyday care combining deep fabric refresh with crisp professional steam finishing.',
    startingPrice: 35,
    turnaround: '36 hrs',
    active: true,
    careHighlights: ['Deep stain pre-treatment', 'Softener-finished rinse', 'Ready-to-wear steam finish'],
  },
  {
    id: 'premium',
    name: 'Premium Garment Care',
    tagline: 'Delicate fabric treatment',
    description: 'Bespoke hand-finished care for Kanjeevaram silks, zari borders, designer wear, and heirlooms.',
    startingPrice: 90,
    turnaround: '72 hrs',
    active: true,
    careHighlights: ['Hand-tested dye fastness', 'Zari & embroidery protection', 'Acid-free tissue wrapping'],
  },
];

export const INITIAL_PRICING_MATRIX: PricingMatrix = {
  shirt: { ironing: 15, wash_fold: 25, dry_clean: 60, wash_iron: 35, premium: 90 },
  trousers: { ironing: 18, wash_fold: 30, dry_clean: 70, wash_iron: 40, premium: 100 },
  suit: { ironing: 40, wash_fold: 70, dry_clean: 180, wash_iron: 95, premium: 250 },
  saree: { ironing: 30, wash_fold: 50, dry_clean: 150, wash_iron: 70, premium: 200 },
  bedsheet: { ironing: 25, wash_fold: 45, dry_clean: 120, wash_iron: 60, premium: 180 },
};

export const INITIAL_SETTINGS: StoreSettings = {
  hubName: 'Korlagunta Laundry Hub',
  hubAddress: '19-3-42, Main Road, Korlagunta, Tirupati, Andhra Pradesh 517501',
  hubCity: 'Tirupati, Andhra Pradesh',
  hubPhone: '+91 877 224 8910',
  hubEmail: 'care@freshdroplaundry.in',
  gstRate: 18,
  gstin: '37AABCF4821D1Z5',
  sacCode: '999712',
  minOrderAmount: 100,
  operatingHours: 'Mon – Sun · 7:30 AM – 9:30 PM',
  rapidoProviderConfigured: false,
};

export const INITIAL_CUSTOMERS: CustomerProfile[] = [
  {
    id: 'CUST-101',
    name: 'Rahul Sharma',
    phone: '+91 98480 12345',
    email: 'rahul.sharma@tirupati.in',
    joinedAt: '2026-01-14T09:30:00.000Z',
    addresses: [
      {
        id: 'ADDR-101-A',
        label: 'Home',
        street: 'Flat 302, Sai Srinivasa Residency, SV Nagar',
        area: 'Korlagunta, Tirupati',
        landmark: 'Near Sri Padmavathi Mahila Park',
        pincode: '517501',
        isDefault: true,
      },
      {
        id: 'ADDR-101-B',
        label: 'Office',
        street: '2nd Floor, Renigunta Road Tech Annex',
        area: 'Tirupati',
        landmark: 'Opp. APSRTC Central Bus Stand',
        pincode: '517501',
        isDefault: false,
      },
    ],
  },
  {
    id: 'CUST-102',
    name: 'Priya Reddy',
    phone: '+91 98481 54321',
    email: 'priya.reddy@example.in',
    joinedAt: '2026-02-02T11:15:00.000Z',
    addresses: [
      {
        id: 'ADDR-102-A',
        label: 'Home',
        street: 'Plot 18, Balaji Colony Phase II',
        area: 'Air Bypass Road, Tirupati',
        landmark: 'Behind Reliance Trends',
        pincode: '517502',
        isDefault: true,
      },
    ],
  },
  {
    id: 'CUST-103',
    name: 'Arun Kumar',
    phone: '+91 99082 77119',
    email: 'arun.k@tirupatitravels.in',
    joinedAt: '2026-02-19T14:40:00.000Z',
    addresses: [
      {
        id: 'ADDR-103-A',
        label: 'Home',
        street: '14-2-91, Tiruchanoor Road',
        area: 'Korlagunta East, Tirupati',
        landmark: 'Near Shilparamam Gate',
        pincode: '517503',
        isDefault: true,
      },
    ],
  },
];

export const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: 'FD-2026-001',
    shortCode: 'FD001',
    invoiceNumber: 'INV-FD-2026-0001',
    customerId: 'CUST-101',
    customerName: 'Rahul Sharma',
    customerPhone: '+91 98480 12345',
    customerEmail: 'rahul.sharma@tirupati.in',
    pickupAddress: 'Flat 302, Sai Srinivasa Residency, SV Nagar, Korlagunta, Tirupati 517501',
    pickupLandmark: 'Near Sri Padmavathi Mahila Park',
    pickupSlot: '08:00 AM – 11:00 AM',
    pickupDate: '2026-11-29',
    returnPreference: 'Customer Hub Collection',
    serviceId: 'wash_iron',
    serviceName: 'Wash & Iron',
    items: [
      { garmentId: 'shirt', garmentName: 'Shirt', quantity: 6, unitPrice: 35, lineTotal: 210 },
      { garmentId: 'trousers', garmentName: 'Trousers', quantity: 2, unitPrice: 40, lineTotal: 80 },
      { garmentId: 'bedsheet', garmentName: 'Bedsheet', quantity: 1, unitPrice: 60, lineTotal: 60 },
    ],
    carePreferences: {
      starch: 'Light',
      packaging: 'Hanger',
      stainNotes: 'Coffee mark on white linen shirt cuff.',
    },
    subtotal: 350,
    cgst: 31.5,
    sgst: 31.5,
    gstAmount: 63,
    totalAmount: 413,
    status: 'Processing',
    currentStage: 6,
    dispatch: {
      id: 'DISP-2026-001',
      orderId: 'FD-2026-001',
      pickupAddress: 'Flat 302, Sai Srinivasa Residency, SV Nagar, Korlagunta, Tirupati 517501',
      destinationAddress: '19-3-42, Main Road, Korlagunta, Tirupati, Andhra Pradesh 517501',
      rapidoRef: 'RPD-TPT-88412',
      bookingStatus: 'Arrived at Hub',
      captainName: 'Venkatesh N.',
      captainVehicle: 'AP-03-DJ-4418',
      captainPhone: '+91 94401 66230',
      captainVerified: true,
      trackingUrl: null,
      estimatedRapidoFare: 42,
      paidDirectlyByCustomer: true,
      updatedAt: '2026-11-29T09:50:00.000Z',
    },
    laundryPayment: {
      id: 'PAY-L-001',
      orderId: 'FD-2026-001',
      customerId: 'CUST-101',
      method: 'UPI',
      subtotal: 350,
      cgst: 31.5,
      sgst: 31.5,
      totalAmount: 413,
      status: 'Paid',
      transactionRef: 'UPI-4332198045',
      paidAt: '2026-11-29T08:15:00.000Z',
    },
    transportPayment: {
      id: 'PAY-T-001',
      orderId: 'FD-2026-001',
      provider: 'Rapido',
      payer: 'Customer Direct',
      amount: 42,
      status: 'Customer Settled',
      recordedAt: '2026-11-29T09:20:00.000Z',
    },
    staffNotes: ['Stain pre-treated with bio-enzyme before gentle cycle.', 'Hanger pack requested by customer.'],
    events: [
      {
        id: 'EVT-101',
        stage: 1,
        title: 'Booking Confirmed',
        description: 'FreshDrop has received your order.',
        actor: 'System',
        timestamp: '2026-11-29T08:15:00.000Z',
      },
      {
        id: 'EVT-102',
        stage: 2,
        title: 'Rapido Pickup Requested',
        description: 'Customer initiated external booking from SV Nagar to Korlagunta Hub.',
        actor: 'Customer',
        timestamp: '2026-11-29T08:22:00.000Z',
      },
      {
        id: 'EVT-103',
        stage: 3,
        title: 'Captain Assigned',
        description: 'Verified Captain Venkatesh N. (AP-03-DJ-4418) assigned for pickup.',
        actor: 'Administrator',
        timestamp: '2026-11-29T08:40:00.000Z',
      },
      {
        id: 'EVT-104',
        stage: 4,
        title: 'Clothes Collected',
        description: '9 garments collected from customer doorstep.',
        actor: 'Hub Staff',
        timestamp: '2026-11-29T09:18:00.000Z',
      },
      {
        id: 'EVT-105',
        stage: 5,
        title: 'Received at Laundry Shop',
        description: 'Tag verified at Korlagunta Laundry Hub intake desk.',
        actor: 'Hub Staff',
        timestamp: '2026-11-29T09:50:00.000Z',
      },
      {
        id: 'EVT-106',
        stage: 6,
        title: 'Processing',
        description: 'Color-separated wash cycle and fabric conditioning in progress.',
        actor: 'Administrator',
        timestamp: '2026-11-29T10:30:00.000Z',
      },
    ],
    createdAt: '2026-11-29T08:15:00.000Z',
    updatedAt: '2026-11-29T10:30:00.000Z',
  },
  {
    id: 'FD-2026-002',
    shortCode: 'FD002',
    invoiceNumber: 'INV-FD-2026-0002',
    customerId: 'CUST-102',
    customerName: 'Priya Reddy',
    customerPhone: '+91 98481 54321',
    customerEmail: 'priya.reddy@example.in',
    pickupAddress: 'Plot 18, Balaji Colony Phase II, Air Bypass Road, Tirupati 517502',
    pickupLandmark: 'Behind Reliance Trends',
    pickupSlot: '11:00 AM – 02:00 PM',
    pickupDate: '2026-11-29',
    returnPreference: 'Customer Hub Collection',
    serviceId: 'dry_clean',
    serviceName: 'Dry Cleaning',
    items: [
      { garmentId: 'suit', garmentName: 'Suit', quantity: 2, unitPrice: 180, lineTotal: 360 },
      { garmentId: 'saree', garmentName: 'Saree', quantity: 1, unitPrice: 150, lineTotal: 150 },
    ],
    carePreferences: {
      starch: 'None',
      packaging: 'Hanger',
      stainNotes: 'Preserve zari pallu fold.',
    },
    subtotal: 510,
    cgst: 45.9,
    sgst: 45.9,
    gstAmount: 91.8,
    totalAmount: 601.8,
    status: 'Pickup',
    currentStage: 3,
    dispatch: {
      id: 'DISP-2026-002',
      orderId: 'FD-2026-002',
      pickupAddress: 'Plot 18, Balaji Colony Phase II, Air Bypass Road, Tirupati 517502',
      destinationAddress: '19-3-42, Main Road, Korlagunta, Tirupati, Andhra Pradesh 517501',
      rapidoRef: 'RPD-TPT-88459',
      bookingStatus: 'Captain Assigned',
      captainName: 'Karthik Reddy',
      captainVehicle: 'AP-03-CK-9012',
      captainPhone: '+91 90004 22190',
      captainVerified: true,
      trackingUrl: null,
      estimatedRapidoFare: 48,
      paidDirectlyByCustomer: true,
      updatedAt: '2026-11-29T11:25:00.000Z',
    },
    laundryPayment: {
      id: 'PAY-L-002',
      orderId: 'FD-2026-002',
      customerId: 'CUST-102',
      method: 'Card',
      subtotal: 510,
      cgst: 45.9,
      sgst: 45.9,
      totalAmount: 601.8,
      status: 'Paid',
      transactionRef: 'RZP-99214011',
      paidAt: '2026-11-29T11:05:00.000Z',
    },
    transportPayment: {
      id: 'PAY-T-002',
      orderId: 'FD-2026-002',
      provider: 'Rapido',
      payer: 'Customer Direct',
      amount: 48,
      status: 'Pending',
      recordedAt: '2026-11-29T11:12:00.000Z',
    },
    staffNotes: ['Awaiting pickup arrival at Korlagunta Hub.'],
    events: [
      {
        id: 'EVT-201',
        stage: 1,
        title: 'Booking Confirmed',
        description: 'FreshDrop has received your order.',
        actor: 'System',
        timestamp: '2026-11-29T11:05:00.000Z',
      },
      {
        id: 'EVT-202',
        stage: 2,
        title: 'Rapido Pickup Requested',
        description: 'Customer initiated external booking.',
        actor: 'Customer',
        timestamp: '2026-11-29T11:12:00.000Z',
      },
      {
        id: 'EVT-203',
        stage: 3,
        title: 'Captain Assigned',
        description: 'Verified Captain Karthik Reddy (AP-03-CK-9012) en route for pickup.',
        actor: 'Administrator',
        timestamp: '2026-11-29T11:25:00.000Z',
      },
    ],
    createdAt: '2026-11-29T11:05:00.000Z',
    updatedAt: '2026-11-29T11:25:00.000Z',
  },
  {
    id: 'FD-2026-003',
    shortCode: 'FD003',
    invoiceNumber: 'INV-FD-2026-0003',
    customerId: 'CUST-103',
    customerName: 'Arun Kumar',
    customerPhone: '+91 99082 77119',
    customerEmail: 'arun.k@tirupatitravels.in',
    pickupAddress: '14-2-91, Tiruchanoor Road, Korlagunta East, Tirupati 517503',
    pickupLandmark: 'Near Shilparamam Gate',
    pickupSlot: '05:00 PM – 08:00 PM',
    pickupDate: '2026-11-27',
    returnPreference: 'Store Return Desk',
    serviceId: 'ironing',
    serviceName: 'Ironing',
    items: [
      { garmentId: 'shirt', garmentName: 'Shirt', quantity: 8, unitPrice: 15, lineTotal: 120 },
      { garmentId: 'saree', garmentName: 'Saree', quantity: 2, unitPrice: 30, lineTotal: 60 },
    ],
    carePreferences: {
      starch: 'Medium',
      packaging: 'Folded',
      stainNotes: 'Crisp starch finish on cotton shirts.',
    },
    subtotal: 180,
    cgst: 16.2,
    sgst: 16.2,
    gstAmount: 32.4,
    totalAmount: 212.4,
    status: 'Completed',
    currentStage: 8,
    dispatch: {
      id: 'DISP-2026-003',
      orderId: 'FD-2026-003',
      pickupAddress: '14-2-91, Tiruchanoor Road, Korlagunta East, Tirupati 517503',
      destinationAddress: '19-3-42, Main Road, Korlagunta, Tirupati, Andhra Pradesh 517501',
      rapidoRef: 'RPD-TPT-87904',
      bookingStatus: 'Arrived at Hub',
      captainName: 'Suresh Babu',
      captainVehicle: 'AP-03-BA-7721',
      captainPhone: '+91 98661 33412',
      captainVerified: true,
      trackingUrl: null,
      estimatedRapidoFare: 35,
      paidDirectlyByCustomer: true,
      updatedAt: '2026-11-28T17:10:00.000Z',
    },
    laundryPayment: {
      id: 'PAY-L-003',
      orderId: 'FD-2026-003',
      customerId: 'CUST-103',
      method: 'UPI',
      subtotal: 180,
      cgst: 16.2,
      sgst: 16.2,
      totalAmount: 212.4,
      status: 'Paid',
      transactionRef: 'UPI-4331029912',
      paidAt: '2026-11-27T17:10:00.000Z',
    },
    transportPayment: {
      id: 'PAY-T-003',
      orderId: 'FD-2026-003',
      provider: 'Rapido',
      payer: 'Customer Direct',
      amount: 35,
      status: 'Customer Settled',
      recordedAt: '2026-11-27T17:45:00.000Z',
    },
    staffNotes: ['Ready on Rack B-4 for customer store pickup.'],
    events: [
      {
        id: 'EVT-301',
        stage: 1,
        title: 'Booking Confirmed',
        description: 'FreshDrop has received your order.',
        actor: 'System',
        timestamp: '2026-11-27T17:10:00.000Z',
      },
      {
        id: 'EVT-302',
        stage: 2,
        title: 'Rapido Pickup Requested',
        description: 'Customer initiated external booking.',
        actor: 'Customer',
        timestamp: '2026-11-27T17:15:00.000Z',
      },
      {
        id: 'EVT-303',
        stage: 3,
        title: 'Captain Assigned',
        description: 'Verified Captain Suresh Babu (AP-03-BA-7721) assigned.',
        actor: 'Administrator',
        timestamp: '2026-11-27T17:25:00.000Z',
      },
      {
        id: 'EVT-304',
        stage: 4,
        title: 'Clothes Collected',
        description: '10 items collected from customer residence.',
        actor: 'Hub Staff',
        timestamp: '2026-11-27T17:45:00.000Z',
      },
      {
        id: 'EVT-305',
        stage: 5,
        title: 'Received at Laundry Shop',
        description: 'Logged at Korlagunta Laundry Hub.',
        actor: 'Hub Staff',
        timestamp: '2026-11-27T18:05:00.000Z',
      },
      {
        id: 'EVT-306',
        stage: 6,
        title: 'Processing',
        description: 'Pre-steam inspection & starch preparation.',
        actor: 'Hub Staff',
        timestamp: '2026-11-28T09:15:00.000Z',
      },
      {
        id: 'EVT-307',
        stage: 7,
        title: 'Ironing Completed',
        description: 'Steam ironing completed and folded.',
        actor: 'Hub Staff',
        timestamp: '2026-11-28T13:40:00.000Z',
      },
      {
        id: 'EVT-308',
        stage: 8,
        title: 'Ready for Customer Collection / Store Return',
        description: 'Ready for customer collection at Korlagunta Hub.',
        actor: 'Administrator',
        timestamp: '2026-11-28T17:10:00.000Z',
      },
    ],
    createdAt: '2026-11-27T17:10:00.000Z',
    updatedAt: '2026-11-28T17:10:00.000Z',
  },
  {
    id: 'FD-2026-004',
    shortCode: 'FD004',
    invoiceNumber: 'INV-FD-2026-0004',
    customerId: 'CUST-101',
    customerName: 'Rahul Sharma',
    customerPhone: '+91 98480 12345',
    customerEmail: 'rahul.sharma@tirupati.in',
    pickupAddress: 'Flat 302, Sai Srinivasa Residency, SV Nagar, Korlagunta, Tirupati 517501',
    pickupLandmark: 'Near Sri Padmavathi Mahila Park',
    pickupSlot: '02:00 PM – 05:00 PM',
    pickupDate: '2026-11-21',
    returnPreference: 'Customer Hub Collection',
    serviceId: 'premium',
    serviceName: 'Premium Garment Care',
    items: [
      { garmentId: 'saree', garmentName: 'Saree', quantity: 2, unitPrice: 200, lineTotal: 400 },
      { garmentId: 'suit', garmentName: 'Suit', quantity: 1, unitPrice: 250, lineTotal: 250 },
    ],
    carePreferences: {
      starch: 'None',
      packaging: 'Hanger',
      stainNotes: 'Silk wedding saree — acid-free tissue wrap requested.',
    },
    subtotal: 650,
    cgst: 58.5,
    sgst: 58.5,
    gstAmount: 117,
    totalAmount: 767,
    status: 'Completed',
    currentStage: 8,
    dispatch: {
      id: 'DISP-2026-004',
      orderId: 'FD-2026-004',
      pickupAddress: 'Flat 302, Sai Srinivasa Residency, SV Nagar, Korlagunta, Tirupati 517501',
      destinationAddress: '19-3-42, Main Road, Korlagunta, Tirupati, Andhra Pradesh 517501',
      rapidoRef: 'RPD-TPT-86110',
      bookingStatus: 'Arrived at Hub',
      captainName: 'Venkatesh N.',
      captainVehicle: 'AP-03-DJ-4418',
      captainPhone: '+91 94401 66230',
      captainVerified: true,
      trackingUrl: null,
      estimatedRapidoFare: 40,
      paidDirectlyByCustomer: true,
      updatedAt: '2026-11-24T12:00:00.000Z',
    },
    laundryPayment: {
      id: 'PAY-L-004',
      orderId: 'FD-2026-004',
      customerId: 'CUST-101',
      method: 'UPI',
      subtotal: 650,
      cgst: 58.5,
      sgst: 58.5,
      totalAmount: 767,
      status: 'Paid',
      transactionRef: 'UPI-4320987114',
      paidAt: '2026-11-21T14:20:00.000Z',
    },
    transportPayment: {
      id: 'PAY-T-004',
      orderId: 'FD-2026-004',
      provider: 'Rapido',
      payer: 'Customer Direct',
      amount: 40,
      status: 'Customer Settled',
      recordedAt: '2026-11-21T15:05:00.000Z',
    },
    staffNotes: ['Wrapped in archival tissue box & suit sleeve.'],
    events: [
      {
        id: 'EVT-401',
        stage: 1,
        title: 'Booking Confirmed',
        description: 'FreshDrop has received your order.',
        actor: 'System',
        timestamp: '2026-11-21T14:20:00.000Z',
      },
      {
        id: 'EVT-408',
        stage: 8,
        title: 'Ready for Customer Collection / Store Return',
        description: 'Order completed and collected by customer.',
        actor: 'Administrator',
        timestamp: '2026-11-24T12:00:00.000Z',
      },
    ],
    createdAt: '2026-11-21T14:20:00.000Z',
    updatedAt: '2026-11-24T12:00:00.000Z',
  },
];

export const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: 'TKT-2026-11',
    customerId: 'CUST-101',
    customerName: 'Rahul Sharma',
    customerPhone: '+91 98480 12345',
    orderId: 'FD-2026-001',
    subject: 'Evening collection timing confirmation',
    message: 'Can I collect FD-2026-001 around 7:30 PM from the Korlagunta hub desk today?',
    status: 'In Review',
    createdAt: '2026-11-29T10:45:00.000Z',
  },
];

export const INITIAL_STAFF: StaffMember[] = [
  { id: 'STF-01', name: 'Nikhil V.', role: 'Administrator', phone: '+91 877 224 8910', active: true },
  { id: 'STF-02', name: 'Ramesh K.', role: 'Hub Operator', phone: '+91 94402 11908', active: true },
  { id: 'STF-03', name: 'Lakshmi Devi', role: 'Quality Desk', phone: '+91 98851 70214', active: true },
];

export class FreshDropStore {
  services: ServiceCatalogItem[] = structuredClone(INITIAL_SERVICES);
  pricingMatrix: PricingMatrix = structuredClone(INITIAL_PRICING_MATRIX);
  settings: StoreSettings = structuredClone(INITIAL_SETTINGS);
  customers: CustomerProfile[] = structuredClone(INITIAL_CUSTOMERS);
  orders: OrderRecord[] = structuredClone(INITIAL_ORDERS);
  tickets: SupportTicket[] = structuredClone(INITIAL_TICKETS);
  staff: StaffMember[] = structuredClone(INITIAL_STAFF);
  idempotencyIndex = new Map<string, OrderRecord>();

  // Ephemeral HMAC signing secret (falls back to randomBytes per process)
  private readonly tokenSecret: Buffer = crypto.randomBytes(32);
  // Server-only scrypt hash when user claims admin passcode in preview (never stored in client)
  private claimedAdminHash: { salt: string; hash: string } | null = null;
  // Pending customer OTP codes in server memory
  private otpMap = new Map<string, { code: string; expiresAt: number }>();

  hasEnvAdminPasscode(): boolean {
    return Boolean(process.env.FRESHDROP_ADMIN_PASSCODE && process.env.FRESHDROP_ADMIN_PASSCODE.trim().length > 0);
  }

  isAdminConfigured(): boolean {
    return this.hasEnvAdminPasscode() || this.claimedAdminHash !== null;
  }

  claimAdminPasscode(passcode: string): boolean {
    if (this.hasEnvAdminPasscode() || this.claimedAdminHash !== null) {
      return false;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
    this.claimedAdminHash = { salt, hash: derived };
    return true;
  }

  verifyAdminPasscode(passcode: string): boolean {
    const envPass = process.env.FRESHDROP_ADMIN_PASSCODE?.trim();
    if (envPass && envPass.length > 0) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPass);
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    }
    if (!this.claimedAdminHash) return false;
    const derived = crypto.scryptSync(passcode, this.claimedAdminHash.salt, 64);
    const stored = Buffer.from(this.claimedAdminHash.hash, 'hex');
    return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
  }

  signToken(payload: { role: 'admin' | 'customer'; sub: string; name: string }): string {
    const data = Buffer.from(
      JSON.stringify({ ...payload, exp: Date.now() + 1000 * 60 * 60 * 12 }),
      'utf8',
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', this.tokenSecret).update(data).digest('base64url');
    return `${data}.${sig}`;
  }

  verifyToken(token: string): { role: 'admin' | 'customer'; sub: string; name: string } | null {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', this.tokenSecret).update(data).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
      if (!parsed.exp || parsed.exp < Date.now()) return null;
      return { role: parsed.role, sub: parsed.sub, name: parsed.name };
    } catch {
      return null;
    }
  }

  requestCustomerOtp(phone: string): string {
    const cleanPhone = this.normalizePhone(phone);
    const code = String(Math.floor(1000 + Math.random() * 9000));
    this.otpMap.set(cleanPhone, { code, expiresAt: Date.now() + 1000 * 60 * 10 });
    return code;
  }

  verifyCustomerOtp(phone: string, code: string, name?: string, email?: string): CustomerProfile | null {
    const cleanPhone = this.normalizePhone(phone);
    const entry = this.otpMap.get(cleanPhone);
    if (!entry || entry.expiresAt < Date.now() || entry.code !== code.trim()) {
      return null;
    }
    this.otpMap.delete(cleanPhone);
    return this.getOrCreateCustomer(cleanPhone, name, email);
  }

  normalizePhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
    if (digits.length === 12 && digits.startsWith('91')) {
      return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
    }
    return phone.trim();
  }

  getOrCreateCustomer(phone: string, name?: string, email?: string): CustomerProfile {
    const cleanPhone = this.normalizePhone(phone);
    const existing = this.customers.find(
      (c) => this.normalizePhone(c.phone) === cleanPhone || c.phone.replace(/\D/g, '').endsWith(cleanPhone.replace(/\D/g, '').slice(-10)),
    );
    if (existing) {
      if (name && name.trim()) existing.name = name.trim();
      if (email && email.trim()) existing.email = email.trim();
      return existing;
    }
    const created: CustomerProfile = {
      id: `CUST-${101 + this.customers.length}`,
      name: name?.trim() || 'Tirupati Customer',
      phone: cleanPhone,
      email: email?.trim() || 'customer@freshdroplaundry.in',
      joinedAt: new Date().toISOString(),
      addresses: [],
    };
    this.customers.push(created);
    return created;
  }

  getPublicTrackingOrder(orderIdOrShort: string): Omit<OrderRecord, 'staffNotes' | 'customerEmail'> & {
    maskedPhone: string;
    maskedAddress: string;
  } | null {
    const query = orderIdOrShort.trim().toUpperCase();
    const order = this.orders.find(
      (o) => o.id.toUpperCase() === query || o.shortCode.toUpperCase() === query,
    );
    if (!order) return null;

    // Business rule #6: Captain details must be verified before displaying them as assigned
    const safeDispatch = {
      ...order.dispatch,
      captainName: order.dispatch.captainVerified ? order.dispatch.captainName : null,
      captainVehicle: order.dispatch.captainVerified ? order.dispatch.captainVehicle : null,
      captainPhone: order.dispatch.captainVerified ? order.dispatch.captainPhone : null,
    };

    // Business rule #9: Mask customer phone & address on unauthenticated tracking view
    const digits = order.customerPhone.replace(/\D/g, '');
    const maskedPhone = digits.length >= 4 ? `••••••${digits.slice(-4)}` : '••••';
    const areaParts = order.pickupAddress.split(',');
    const maskedAddress =
      areaParts.length >= 2 ? `${areaParts.slice(-2).join(',').trim()}` : 'Tirupati Pickup Area';

    const { customerEmail: _omitEmail, staffNotes: _omitNotes, ...publicOrder } = order;

    return {
      ...publicOrder,
      customerPhone: maskedPhone,
      pickupAddress: maskedAddress,
      dispatch: safeDispatch,
      maskedPhone,
      maskedAddress,
    };
  }

  getAdminOverview(): AdminOverviewResponse {
    const paidLaundryRevenue = this.orders
      .filter((o) => o.status !== 'Cancelled' && o.laundryPayment.status === 'Paid')
      .reduce((sum, o) => sum + o.laundryPayment.totalAmount, 0);

    // Sample baseline historical ledger + live order delta so KPIs reflect realistic operations
    const baselineOrders = 124;
    const baselineRevenue = 46600;
    const totalOrders = baselineOrders + this.orders.length;
    const laundryRevenue = Math.round(baselineRevenue + paidLaundryRevenue);
    // Business rule #4: Rapido fare belongs to Rapido when paid directly by customer
    const rapidoExpenses = this.orders
      .filter((o) => o.transportPayment.payer === 'FreshDrop Subsidized')
      .reduce((sum, o) => sum + o.transportPayment.amount, 0);
    const operatingProfit = rapidoExpenses > 0 ? laundryRevenue - rapidoExpenses : 0;

    return {
      kpis: {
        totalOrders,
        laundryRevenue,
        rapidoExpenses,
        operatingProfit,
        activeOrdersCount: this.orders.filter((o) => o.status !== 'Completed' && o.status !== 'Cancelled').length,
      },
      weeklyRevenue: [
        { day: 'Mon', revenue: 5400, orders: 14 },
        { day: 'Tue', revenue: 6200, orders: 17 },
        { day: 'Wed', revenue: 5950, orders: 16 },
        { day: 'Thu', revenue: 7350, orders: 20 },
        { day: 'Fri', revenue: 8100, orders: 22 },
        { day: 'Sat', revenue: 9450, orders: 25 },
        { day: 'Sun', revenue: Math.min(9900, 6050 + Math.round(paidLaundryRevenue * 0.4)), orders: 14 + this.orders.length },
      ],
      rapidoIntegrationStatus: [
        { configuration: 'Integration credentials', status: this.settings.rapidoProviderConfigured ? 'Configured' : 'Not configured' },
        { configuration: 'Booking handoff', status: this.settings.rapidoProviderConfigured ? 'Automated' : 'Pending setup' },
        { configuration: 'Webhook verification', status: this.settings.rapidoProviderConfigured ? 'Verified' : 'Pending setup' },
        { configuration: 'Captain data', status: this.settings.rapidoProviderConfigured ? 'Synced' : 'Awaiting provider' },
        { configuration: 'Tracking link', status: this.settings.rapidoProviderConfigured ? 'Live URL active' : 'Awaiting provider' },
      ],
    };
  }

  recomputeServiceStartingPrices(): void {
    for (const svc of this.services) {
      const prices = (Object.keys(this.pricingMatrix) as GarmentId[]).map(
        (g) => this.pricingMatrix[g][svc.id],
      );
      svc.startingPrice = Math.min(...prices);
    }
  }

  appendEvent(
    order: OrderRecord,
    stage: OrderStage,
    title: string,
    description: string,
    actor: OrderEvent['actor'],
  ): void {
    order.events.push({
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      stage,
      title,
      description,
      actor,
      timestamp: new Date().toISOString(),
    });
    order.updatedAt = new Date().toISOString();
  }

  mapStageToStatus(stage: OrderStage): OrderStatus {
    if (stage === 1) return 'Confirmed';
    if (stage === 2 || stage === 3 || stage === 4) return 'Pickup';
    if (stage === 5 || stage === 6 || stage === 7) return 'Processing';
    return 'Completed';
  }

  createOrder(input: {
    idempotencyKey: string;
    serviceId: ServiceId;
    quantities: Partial<Record<GarmentId, number>>;
    carePreferences: { starch: 'None' | 'Light' | 'Medium'; packaging: 'Folded' | 'Hanger'; stainNotes: string };
    pickupAddress: string;
    pickupLandmark: string;
    pickupDate: string;
    pickupSlot: string;
    returnPreference: 'Customer Hub Collection' | 'Store Return Desk';
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    paymentMethod: 'UPI' | 'Card' | 'Netbanking' | 'Pay at Hub';
  }): OrderRecord {
    // Business rule #8: Duplicate booking requests prevented using idempotency keys
    const cached = this.idempotencyIndex.get(input.idempotencyKey);
    if (cached) return cached;

    const service = this.services.find((s) => s.id === input.serviceId && s.active);
    if (!service) {
      throw new Error('Selected laundry service is currently unavailable.');
    }

    const items = GARMENTS.map((garment) => {
      const qty = Math.max(0, Math.floor(Number(input.quantities[garment.id] ?? 0)));
      const unitPrice = this.pricingMatrix[garment.id][service.id];
      return {
        garmentId: garment.id,
        garmentName: garment.name,
        quantity: qty,
        unitPrice,
        lineTotal: qty * unitPrice,
      };
    }).filter((item) => item.quantity > 0);

    if (items.length === 0) {
      throw new Error('Please add at least one garment to place a booking.');
    }

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    if (subtotal < this.settings.minOrderAmount) {
      throw new Error(`Minimum laundry order amount is ₹${this.settings.minOrderAmount}.`);
    }

    const halfGstRate = this.settings.gstRate / 2;
    const cgst = Number(((subtotal * halfGstRate) / 100).toFixed(2));
    const sgst = Number(((subtotal * halfGstRate) / 100).toFixed(2));
    const gstAmount = Number((cgst + sgst).toFixed(2));
    const totalAmount = Number((subtotal + gstAmount).toFixed(2));

    const customer = this.getOrCreateCustomer(input.customerPhone, input.customerName, input.customerEmail);
    const seq = this.orders.length + 1;
    const orderNum = String(seq).padStart(3, '0');
    const id = `FD-2026-${orderNum}`;
    const shortCode = `FD${orderNum}`;
    const invoiceNumber = `INV-FD-2026-${String(seq).padStart(4, '0')}`;
    const now = new Date().toISOString();

    const newOrder: OrderRecord = {
      id,
      shortCode,
      invoiceNumber,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerEmail: customer.email,
      pickupAddress: input.pickupAddress.trim(),
      pickupLandmark: input.pickupLandmark.trim(),
      pickupSlot: input.pickupSlot,
      pickupDate: input.pickupDate,
      returnPreference: input.returnPreference,
      serviceId: service.id,
      serviceName: service.name,
      items,
      carePreferences: input.carePreferences,
      subtotal,
      cgst,
      sgst,
      gstAmount,
      totalAmount,
      status: 'Confirmed',
      currentStage: 1,
      // Business rule #1 & #2: At most 1 Rapido pickup dispatch per order, always Customer Home -> Korlagunta Hub
      dispatch: {
        id: `DISP-2026-${orderNum}`,
        orderId: id,
        pickupAddress: input.pickupAddress.trim(),
        destinationAddress: this.settings.hubAddress,
        rapidoRef: null,
        bookingStatus: 'Not Requested',
        captainName: null,
        captainVehicle: null,
        captainPhone: null,
        captainVerified: false,
        trackingUrl: null,
        estimatedRapidoFare: 42,
        paidDirectlyByCustomer: true,
        updatedAt: now,
      },
      // Business rule #5: Separate Laundry Payment and Transport Payment records
      laundryPayment: {
        id: `PAY-L-${orderNum}`,
        orderId: id,
        customerId: customer.id,
        method: input.paymentMethod,
        subtotal,
        cgst,
        sgst,
        totalAmount,
        status: input.paymentMethod === 'Pay at Hub' ? 'Pending' : 'Paid',
        transactionRef: `${input.paymentMethod.toUpperCase().replace(/\s+/g, '')}-${Math.floor(10000000 + Math.random() * 89999999)}`,
        paidAt: now,
      },
      transportPayment: {
        id: `PAY-T-${orderNum}`,
        orderId: id,
        provider: 'Rapido',
        payer: 'Customer Direct',
        amount: 42,
        status: 'Pending',
        recordedAt: now,
      },
      staffNotes: [],
      events: [
        {
          id: `EVT-${Date.now()}`,
          stage: 1,
          title: 'Booking Confirmed',
          description: 'FreshDrop has received your order.',
          actor: 'System',
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    this.orders.unshift(newOrder);
    this.idempotencyIndex.set(input.idempotencyKey, newOrder);
    return newOrder;
  }
}

export const store = new FreshDropStore();

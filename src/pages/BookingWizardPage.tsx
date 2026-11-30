import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  GarmentCatalogItem,
  GarmentId,
  OrderRecord,
  PricingMatrix,
  ServiceCatalogItem,
  ServiceId,
  StoreSettings,
} from '../types/freshdrop.ts';

interface BookingWizardPageProps {
  services: ServiceCatalogItem[];
  garments: GarmentCatalogItem[];
  pricingMatrix: PricingMatrix;
  settings: StoreSettings;
  initialServiceId?: ServiceId;
  initialQuantities?: Partial<Record<GarmentId, number>>;
  initialAddress?: string;
  onOrderCreated: (order: OrderRecord, customerToken?: string) => void;
  onTrackOrder: (orderId: string) => void;
}

const STEP_LABELS = [
  'Service Selection',
  'Garment Quantities',
  'Care Preferences',
  'Pickup Address',
  'Date & Time Slot',
  'Return Preference',
  'Contact Details',
  'Order & GST Review',
  'FreshDrop Payment',
  'Rapido Pickup Handoff',
];

const TIRUPATI_PRESETS = [
  {
    label: 'SV Nagar, Korlagunta',
    address: 'Flat 302, Sai Srinivasa Residency, SV Nagar, Korlagunta, Tirupati 517501',
    landmark: 'Near Sri Padmavathi Mahila Park',
  },
  {
    label: 'Balaji Colony, Air Bypass Road',
    address: 'Plot 18, Balaji Colony Phase II, Air Bypass Road, Tirupati 517502',
    landmark: 'Behind Reliance Trends',
  },
  {
    label: 'Tiruchanoor Road',
    address: '14-2-91, Tiruchanoor Road, Korlagunta East, Tirupati 517503',
    landmark: 'Near Shilparamam Gate',
  },
];

const PICKUP_SLOTS = [
  '08:00 AM – 11:00 AM',
  '11:00 AM – 02:00 PM',
  '02:00 PM – 05:00 PM',
  '05:00 PM – 08:00 PM',
];

export function BookingWizardPage({
  services,
  garments,
  pricingMatrix,
  settings,
  initialServiceId,
  initialQuantities,
  initialAddress,
  onOrderCreated,
  onTrackOrder,
}: BookingWizardPageProps) {
  const activeServices = services.filter((s) => s.active);
  const [step, setStep] = useState<number>(1);
  const [serviceId, setServiceId] = useState<ServiceId>(
    initialServiceId && activeServices.some((s) => s.id === initialServiceId)
      ? initialServiceId
      : activeServices[0]?.id ?? 'ironing',
  );
  const [quantities, setQuantities] = useState<Record<GarmentId, number>>({
    shirt: initialQuantities?.shirt ?? 3,
    trousers: initialQuantities?.trousers ?? 2,
    suit: initialQuantities?.suit ?? 0,
    saree: initialQuantities?.saree ?? 0,
    bedsheet: initialQuantities?.bedsheet ?? 0,
  });
  const [starch, setStarch] = useState<'None' | 'Light' | 'Medium'>('Light');
  const [packaging, setPackaging] = useState<'Folded' | 'Hanger'>('Folded');
  const [stainNotes, setStainNotes] = useState('');
  const [pickupAddress, setPickupAddress] = useState(
    initialAddress || TIRUPATI_PRESETS[0].address,
  );
  const [pickupLandmark, setPickupLandmark] = useState(TIRUPATI_PRESETS[0].landmark);
  const [pickupDate, setPickupDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [pickupSlot, setPickupSlot] = useState(PICKUP_SLOTS[0]);
  const [returnPreference, setReturnPreference] = useState<'Customer Hub Collection' | 'Store Return Desk'>(
    'Customer Hub Collection',
  );
  const [customerName, setCustomerName] = useState('Rahul Sharma');
  const [customerPhone, setCustomerPhone] = useState('+91 98480 12345');
  const [customerEmail, setCustomerEmail] = useState('rahul.sharma@tirupati.in');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Netbanking' | 'Pay at Hub'>('UPI');
  const [idempotencyKey] = useState(() => `FD-KEY-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [rapidoRefInput, setRapidoRefInput] = useState('');
  const [handoffMessage, setHandoffMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'pickup' | 'hub' | null>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) ?? activeServices[0],
    [services, activeServices, serviceId],
  );

  const lineItems = useMemo(
    () =>
      garments
        .map((g) => {
          const qty = quantities[g.id] ?? 0;
          const unitPrice = pricingMatrix[g.id][serviceId];
          return { ...g, qty, unitPrice, lineTotal: qty * unitPrice };
        })
        .filter((item) => item.qty > 0),
    [garments, quantities, pricingMatrix, serviceId],
  );

  const subtotal = useMemo(
    () => lineItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [lineItems],
  );
  const cgst = Number(((subtotal * (settings.gstRate / 2)) / 100).toFixed(2));
  const sgst = Number(((subtotal * (settings.gstRate / 2)) / 100).toFixed(2));
  const totalAmount = Number((subtotal + cgst + sgst).toFixed(2));

  const updateQty = (id: GarmentId, delta: number) => {
    setError(null);
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(50, (prev[id] ?? 0) + delta)),
    }));
  };

  const validateCurrentStep = (): string | null => {
    if (step === 2) {
      if (lineItems.length === 0) return 'Add at least one garment to continue.';
      if (subtotal < settings.minOrderAmount) {
        return `Minimum laundry order amount is ₹${settings.minOrderAmount}. Current subtotal is ₹${subtotal}.`;
      }
    }
    if (step === 4 && pickupAddress.trim().length < 10) {
      return 'Please enter your complete Tirupati house/flat address.';
    }
    if (step === 5 && (!pickupDate || !pickupSlot)) {
      return 'Please select both pickup date and slot.';
    }
    if (step === 7) {
      if (!customerName.trim()) return 'Please enter your full name.';
      if (customerPhone.replace(/\D/g, '').length < 10) return 'Please enter a valid 10-digit mobile number.';
    }
    return null;
  };

  const handleNext = async () => {
    const validationError = validateCurrentStep();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);

    if (step === 9) {
      setSubmitting(true);
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': idempotencyKey,
          },
          body: JSON.stringify({
            serviceId,
            quantities,
            carePreferences: { starch, packaging, stainNotes },
            pickupAddress,
            pickupLandmark,
            pickupDate,
            pickupSlot,
            returnPreference,
            customerName,
            customerPhone,
            customerEmail,
            paymentMethod,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not confirm booking.');
        }
        setCreatedOrder(data.order);
        onOrderCreated(data.order, data.customerToken);
        setStep(10);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to process booking.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setStep((prev) => Math.min(10, prev + 1));
  };

  const copyText = async (text: string, field: 'pickup' | 'hub') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setHandoffMessage('Copy unavailable in this browser; please select and copy the address text.');
    }
  };

  const recordRapidoHandoff = async (openExternal: boolean) => {
    if (!createdOrder) return;
    try {
      const res = await fetch(`/api/orders/${createdOrder.id}/rapido-handoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rapidoRef: rapidoRefInput.trim() || undefined }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setCreatedOrder((prev) =>
          prev
            ? {
                ...prev,
                currentStage: data.order.currentStage,
                status: data.order.status,
                dispatch: data.order.dispatch,
              }
            : prev,
        );
        setHandoffMessage(
          rapidoRefInput.trim()
            ? `Rapido reference ${rapidoRefInput.trim()} linked to ${createdOrder.id}.`
            : 'Rapido pickup handoff initiated. Complete the booking in Rapido to Korlagunta Hub.',
        );
      }
      if (openExternal) {
        window.open('https://www.rapido.bike/', '_blank', 'noopener,noreferrer');
      }
    } catch {
      setHandoffMessage('Could not record Rapido handoff right now.');
    }
  };

  const pct = step * 10;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {/* Wizard Header */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">New Laundry Booking</h1>
              <p className="mt-0.5 text-xs text-slate-500">
                10 steps · One-way Rapido pickup to Korlagunta Hub
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                STEP {step} OF 10
              </p>
              <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">{pct}% completed</p>
            </div>
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <p className="font-display text-lg font-semibold text-slate-900">
              {STEP_LABELS[step - 1]}
            </p>
            {step < 10 && subtotal > 0 && (
              <p className="font-mono text-sm font-semibold text-slate-800 tabular-nums">
                Est. Total: ₹{totalAmount.toFixed(2)}
              </p>
            )}
          </div>

          {error && (
            <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {/* Step Body */}
          <div className="mt-6">
            {step === 1 && (
              <div>
                <p className="text-sm text-slate-600">Select your laundry service</p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activeServices.map((svc) => {
                    const selected = svc.id === serviceId;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => setServiceId(svc.id)}
                        className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex w-full items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-base font-bold text-slate-900">{svc.name}</p>
                            <p className="mt-1 text-xs text-slate-600">{svc.tagline}</p>
                          </div>
                          <span className="font-mono text-xs font-semibold text-emerald-700 whitespace-nowrap tabular-nums">
                            Starting at ₹{svc.startingPrice}
                          </span>
                        </div>
                        <p className="mt-3 text-xs text-slate-500">{svc.turnaround} turnaround</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <p className="text-sm text-slate-600">
                  Specify garment counts for <strong className="text-slate-900">{selectedService?.name}</strong> (minimum ₹
                  {settings.minOrderAmount}).
                </p>
                <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200">
                  {garments.map((g) => {
                    const price = pricingMatrix[g.id][serviceId];
                    const qty = quantities[g.id] ?? 0;
                    return (
                      <div key={g.id} className="flex items-center justify-between px-5 py-4">
                        <div>
                          <p className="font-medium text-slate-900">{g.name}</p>
                          <p className="font-mono text-xs text-slate-500 tabular-nums">
                            ₹{price} {g.unitLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateQty(g.id, -1)}
                              aria-label={`Remove one ${g.name}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(g.id, 1)}
                              aria-label={`Add one ${g.name}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                          <span className="w-20 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                            ₹{qty * price}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-900">Starch Preference</label>
                  <div className="mt-2 grid grid-cols-3 gap-3">
                    {(['None', 'Light', 'Medium'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setStarch(opt)}
                        className={`rounded-lg border px-4 py-2.5 text-sm font-medium cursor-pointer ${
                          starch === opt
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-900">Packaging Style</label>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    {(['Folded', 'Hanger'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setPackaging(opt)}
                        className={`rounded-lg border px-4 py-2.5 text-sm font-medium cursor-pointer ${
                          packaging === opt
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt === 'Hanger' ? 'Hanger Pack (Suit / Shirts)' : 'Neatly Folded Stack'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="stain-notes" className="block text-sm font-medium text-slate-900">
                    Fabric &amp; Stain Instructions (Optional)
                  </label>
                  <textarea
                    id="stain-notes"
                    rows={3}
                    value={stainNotes}
                    onChange={(e) => setStainNotes(e.target.value)}
                    placeholder="e.g., Gentle cycle on silk border, coffee spot on white shirt cuff..."
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">Quick Tirupati Pickup Presets</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {TIRUPATI_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setPickupAddress(p.address);
                          setPickupLandmark(p.landmark);
                        }}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="pickup-address" className="block text-sm font-medium text-slate-900">
                    Doorstep Pickup Address (Tirupati)
                  </label>
                  <textarea
                    id="pickup-address"
                    rows={3}
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="pickup-landmark" className="block text-sm font-medium text-slate-900">
                    Nearby Landmark
                  </label>
                  <input
                    id="pickup-landmark"
                    type="text"
                    value={pickupLandmark}
                    onChange={(e) => setPickupLandmark(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">Rapido Route:</span> Customer Home →{' '}
                  {settings.hubName} ({settings.hubAddress})
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="pickup-date" className="block text-sm font-medium text-slate-900">
                    Pickup Date
                  </label>
                  <input
                    id="pickup-date"
                    type="date"
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="mt-1.5 w-full max-w-xs rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-900">Select Rapido Pickup Window</p>
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {PICKUP_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setPickupSlot(slot)}
                        className={`rounded-lg border px-4 py-3 text-left font-mono text-sm cursor-pointer ${
                          pickupSlot === slot
                            ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  FreshDrop uses Rapido exclusively for doorstep collection to Korlagunta Hub. Choose
                  how you prefer to receive finished garments:
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        id: 'Customer Hub Collection',
                        title: 'Customer Hub Collection',
                        desc: 'Collect freshly pressed clothes directly from Korlagunta Laundry Hub counter.',
                      },
                      {
                        id: 'Store Return Desk',
                        title: 'Store Return Desk Pickup',
                        desc: 'Priority express bag staging at the Korlagunta Store Return Desk (7:30 AM – 9:30 PM).',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setReturnPreference(opt.id)}
                      className={`rounded-xl border p-5 text-left cursor-pointer ${
                        returnPreference === opt.id
                          ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="font-display text-base font-semibold text-slate-900">{opt.title}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 7 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="cust-name" className="block text-sm font-medium text-slate-900">
                    Full Name
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cust-phone" className="block text-sm font-medium text-slate-900">
                    Mobile Number
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cust-email" className="block text-sm font-medium text-slate-900">
                    Email for Tax Invoice
                  </label>
                  <input
                    id="cust-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {step === 8 && (
              <div className="space-y-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                  <div className="flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Service</p>
                      <p className="font-semibold text-slate-900">{selectedService?.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Pickup Slot</p>
                      <p className="font-mono text-xs font-medium text-slate-900">
                        {pickupDate} · {pickupSlot}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Care &amp; Packaging</p>
                      <p className="text-xs font-medium text-slate-900">
                        {starch} starch · {packaging}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-sm">
                    {lineItems.map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span className="text-slate-700">
                          {item.name} × {item.qty} (@ ₹{item.unitPrice})
                        </span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums">
                          ₹{item.lineTotal.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Laundry Subtotal</span>
                      <span className="font-mono tabular-nums">₹{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>CGST ({settings.gstRate / 2}%)</span>
                      <span className="font-mono tabular-nums">₹{cgst.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>SGST ({settings.gstRate / 2}%)</span>
                      <span className="font-mono tabular-nums">₹{sgst.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-base font-bold text-slate-900">
                      <span>FreshDrop Payable Total</span>
                      <span className="font-mono tabular-nums">₹{totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600">
                  <strong className="text-slate-900">Separate Transport Record:</strong> Estimated Rapido
                  Captain fare (~₹42) is paid directly to Rapido during Step 10 handoff and is not added
                  to your FreshDrop invoice.
                </div>
              </div>
            )}

            {step === 9 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  Choose a FreshDrop laundry payment option for{' '}
                  <span className="font-mono font-semibold text-slate-900">₹{totalAmount.toFixed(2)}</span>:
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      { id: 'UPI', title: 'UPI Instant Pay', desc: 'PhonePe, GPay, Paytm, BHIM' },
                      { id: 'Card', title: 'Credit / Debit Card', desc: 'Visa, Mastercard, RuPay' },
                      { id: 'Netbanking', title: 'Netbanking', desc: 'SBI, HDFC, ICICI, Axis' },
                      { id: 'Pay at Hub', title: 'Pay at Korlagunta Hub', desc: 'Settle at collection counter' },
                    ] as const
                  ).map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id)}
                      className={`rounded-xl border p-4 text-left cursor-pointer ${
                        paymentMethod === method.id
                          ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="font-display text-sm font-bold text-slate-900">{method.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{method.desc}</p>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>Protected against duplicate charges via Idempotency Key {idempotencyKey.slice(0, 14)}</span>
                </div>
              </div>
            )}

            {step === 10 && createdOrder && (
              <div className="space-y-6">
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <p className="font-display text-lg font-bold text-emerald-950">
                      Booking Confirmed · {createdOrder.id}
                    </p>
                    <p className="mt-1 text-sm text-emerald-900">
                      FreshDrop has received your order ({createdOrder.serviceName},{' '}
                      <span className="font-mono">₹{createdOrder.totalAmount.toFixed(2)}</span>{' '}
                      {createdOrder.laundryPayment.status}). Now initiate your one-way Rapido pickup to
                      our Korlagunta Hub.
                    </p>
                  </div>
                </div>

                {/* Rapido Handoff Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Rapido Pickup Handoff (Customer Home → Korlagunta Hub)
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">Pickup Address</span>
                        <button
                          type="button"
                          onClick={() => copyText(createdOrder.dispatch.pickupAddress, 'pickup')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                        >
                          {copiedField === 'pickup' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedField === 'pickup' ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
                        {createdOrder.dispatch.pickupAddress}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">Destination (Hub)</span>
                        <button
                          type="button"
                          onClick={() => copyText(createdOrder.dispatch.destinationAddress, 'hub')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                        >
                          {copiedField === 'hub' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedField === 'hub' ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <p className="mt-1.5 flex items-start gap-1 text-xs leading-relaxed text-slate-800">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                        <span>{createdOrder.dispatch.destinationAddress}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => recordRapidoHandoff(true)}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <span>Open Rapido Pickup Booking</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <div className="flex flex-1 min-w-[220px] items-center gap-2">
                      <input
                        type="text"
                        value={rapidoRefInput}
                        onChange={(e) => setRapidoRefInput(e.target.value)}
                        placeholder="Optional: Paste Rapido Booking Ref (e.g. RPD-9012)"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => recordRapidoHandoff(false)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                      >
                        Save Ref
                      </button>
                    </div>
                  </div>

                  {handoffMessage && (
                    <p className="text-xs font-medium text-emerald-800">{handoffMessage}</p>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onTrackOrder(createdOrder.id)}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <span>Track {createdOrder.id} Live (8 Stages)</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Wizard Footer Controls */}
          {step < 10 && (
            <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5">
              <button
                type="button"
                disabled={step === 1 || submitting}
                onClick={() => {
                  setError(null);
                  setStep((prev) => Math.max(1, prev - 1));
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {submitting
                    ? 'Confirming Booking...'
                    : step === 9
                    ? `Confirm & Pay ₹${totalAmount.toFixed(2)}`
                    : 'Continue'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

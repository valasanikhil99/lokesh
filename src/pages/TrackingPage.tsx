import {
  CheckCircle2,
  Circle,
  ExternalLink,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import type { OrderRecord, OrderStage, StoreSettings } from '../types/freshdrop.ts';

interface TrackingPageProps {
  initialOrderId: string;
  settings: StoreSettings;
}

const EIGHT_STAGES: Array<{ stage: OrderStage; title: string; subtitle: string }> = [
  { stage: 1, title: 'Booking Confirmed', subtitle: 'FreshDrop has received your order.' },
  { stage: 2, title: 'Rapido Pickup Requested', subtitle: 'Customer initiated external booking.' },
  { stage: 3, title: 'Captain Assigned', subtitle: 'Captain name, vehicle number and phone.' },
  { stage: 4, title: 'Clothes Collected', subtitle: 'Garments collected from customer doorstep.' },
  { stage: 5, title: 'Received at Laundry Shop', subtitle: 'Checked in at Korlagunta Laundry Hub.' },
  { stage: 6, title: 'Processing', subtitle: 'Sorting, wash cycle, and fabric care underway.' },
  { stage: 7, title: 'Ironing Completed', subtitle: 'Professional steam ironing and inspection done.' },
  { stage: 8, title: 'Ready for Customer Collection / Store Return', subtitle: 'Packed and ready for collection at Korlagunta Hub.' },
];

type PublicTrackedOrder = Omit<OrderRecord, 'staffNotes' | 'customerEmail'> & {
  maskedPhone?: string;
  maskedAddress?: string;
};

export function TrackingPage({ initialOrderId, settings }: TrackingPageProps) {
  const [query, setQuery] = useState(initialOrderId || 'FD-2026-001');
  const [order, setOrder] = useState<PublicTrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [handoffNote, setHandoffNote] = useState<string | null>(null);

  const fetchOrder = async (targetId: string) => {
    const clean = targetId.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setHandoffNote(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Order not found.');
      }
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Unable to fetch order status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder(initialOrderId || 'FD-2026-001');
  }, [initialOrderId]);

  const initiatePickup = async () => {
    if (!order) return;
    try {
      const res = await fetch(`/api/orders/${order.id}/rapido-handoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setOrder(data.order);
        setHandoffNote('Rapido external pickup handoff recorded.');
      }
    } catch {
      setHandoffNote('Unable to record pickup handoff right now.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-emerald-700">Live Order Tracking</p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
              Eight-Stage Laundry &amp; Pickup Timeline
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">Sample orders:</span>
            {['FD-2026-001', 'FD-2026-002', 'FD-2026-003'].map((sampleId) => (
              <button
                key={sampleId}
                type="button"
                onClick={() => {
                  setQuery(sampleId);
                  fetchOrder(sampleId);
                }}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-slate-700 hover:border-emerald-600 hover:text-emerald-700 cursor-pointer"
              >
                {sampleId}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchOrder(query);
          }}
          className="mt-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2"
        >
          <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Order ID (e.g., FD-2026-001 or FD001)"
            aria-label="Order ID"
            className="w-full bg-transparent px-2 py-2 font-mono text-sm text-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 whitespace-nowrap cursor-pointer"
          >
            {loading ? 'Searching...' : 'Track Order'}
          </button>
        </form>

        {error && (
          <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
            {error}
          </div>
        )}

        {order && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: 8-stage timeline */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <p className="font-mono text-lg font-bold text-slate-900">Order {order.id}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {order.serviceName} · {order.pickupDate} ({order.pickupSlot})
                    </p>
                  </div>
                  <StatusLabel status={order.status} />
                </div>

                {order.status === 'Cancelled' && (
                  <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                    This order has been cancelled. Any online laundry payment has been marked for refund.
                  </div>
                )}

                <ol className="mt-6 space-y-5">
                  {EIGHT_STAGES.map((item) => {
                    const isDone = order.currentStage > item.stage || (order.currentStage === 8 && item.stage === 8);
                    const isCurrent = order.currentStage === item.stage && item.stage < 8;
                    const eventMatch = [...order.events]
                      .reverse()
                      .find((ev) => ev.stage === item.stage);

                    return (
                      <li key={item.stage} className="relative flex gap-4">
                        <div className="flex flex-col items-center">
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                          ) : isCurrent ? (
                            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-emerald-600 bg-emerald-50">
                              <div className="h-2 w-2 rounded-full bg-emerald-600" />
                            </div>
                          ) : (
                            <Circle className="h-5 w-5 shrink-0 text-slate-300" aria-hidden="true" />
                          )}
                          {item.stage < 8 && (
                            <div
                              className={`mt-1 w-px flex-1 min-h-[20px] ${
                                isDone ? 'bg-emerald-300' : 'bg-slate-200'
                              }`}
                            />
                          )}
                        </div>

                        <div className="flex-1 pb-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p
                              className={`font-display text-sm font-semibold ${
                                isDone || isCurrent ? 'text-slate-900' : 'text-slate-400'
                              }`}
                            >
                              {item.stage}. {item.title}
                            </p>
                            {isDone && (
                              <span className="font-mono text-[11px] font-medium text-emerald-700">
                                Complete
                              </span>
                            )}
                            {isCurrent && (
                              <span className="font-mono text-[11px] font-medium text-sky-700">
                                In progress
                              </span>
                            )}
                          </div>

                          <p className={`mt-0.5 text-xs ${isDone || isCurrent ? 'text-slate-600' : 'text-slate-400'}`}>
                            {eventMatch?.description || item.subtitle}
                          </p>

                          {eventMatch && (
                            <p className="mt-1 font-mono text-[11px] text-slate-400">
                              {new Date(eventMatch.timestamp).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          )}

                          {/* Stage 3 Captain info (strictly verified-only per Business Rule #6) */}
                          {item.stage === 3 && order.currentStage >= 3 && (
                            <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                              {order.dispatch.captainVerified && order.dispatch.captainName ? (
                                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                                  <div>
                                    <span className="text-slate-500">Captain:</span>{' '}
                                    <span className="font-medium text-slate-900">{order.dispatch.captainName}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500">Vehicle:</span>{' '}
                                    <span className="font-mono font-medium text-slate-900">{order.dispatch.captainVehicle}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500">Phone:</span>{' '}
                                    <span className="font-mono font-medium text-slate-900">{order.dispatch.captainPhone}</span>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 text-amber-800">
                                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                                  <span>Captain details pending hub verification before display.</span>
                                </div>
                              )}
                            </div>
                          )}

                          {item.stage === 1 && order.currentStage === 1 && order.status !== 'Cancelled' && (
                            <div className="mt-3">
                              <button
                                type="button"
                                onClick={initiatePickup}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                              >
                                <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Initiate Rapido Pickup Handoff</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
                {handoffNote && <p className="mt-4 text-xs font-medium text-emerald-700">{handoffNote}</p>}
              </div>
            </div>

            {/* Right: Destination, Rapido Live Status Policy, Garment Summary */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-sm font-bold text-slate-900">
                  Pickup &amp; Hub Destination
                </h2>
                <div className="mt-4 space-y-3 text-xs">
                  <div>
                    <p className="text-slate-500">Customer Pickup Area</p>
                    <p className="mt-0.5 font-medium text-slate-800">
                      {order.maskedAddress || order.pickupAddress}
                    </p>
                    <p className="mt-0.5 font-mono text-slate-500">Contact: {order.maskedPhone || order.customerPhone}</p>
                  </div>
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-slate-500">Destination</p>
                    <p className="mt-0.5 flex items-start gap-1.5 font-medium text-slate-900">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                      <span>{settings.hubName} — {settings.hubAddress}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-semibold text-slate-900">Rapido Live Location</p>
                  {order.dispatch.trackingUrl ? (
                    <a
                      href={order.dispatch.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline"
                    >
                      <span>Open Authorized Rapido Tracking</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <p className="mt-1.5 leading-relaxed text-slate-600">
                      Rapido live location is shown only when the authorized integration provides a
                      tracking URL. Laundry progress is updated independently.
                    </p>
                  )}
                  {order.dispatch.rapidoRef && (
                    <p className="mt-2 font-mono text-[11px] text-slate-500">
                      Dispatch Ref: {order.dispatch.rapidoRef}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-sm font-bold text-slate-900">
                  Garment Breakdown &amp; Invoice
                </h2>
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {order.items.map((item) => (
                    <div key={item.garmentId} className="flex justify-between py-2">
                      <span className="text-slate-700">
                        {item.garmentName} × {item.quantity}
                      </span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        ₹{item.lineTotal.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 space-y-1 border-t border-slate-200 pt-3 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">₹{order.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>GST (CGST + SGST)</span>
                    <span className="font-mono tabular-nums">₹{order.gstAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-1 text-sm font-bold text-slate-900">
                    <span>FreshDrop Total ({order.laundryPayment.status})</span>
                    <span className="font-mono tabular-nums">₹{order.totalAmount.toFixed(2)}</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <Phone className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Korlagunta Hub Helpdesk: {settings.hubPhone}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

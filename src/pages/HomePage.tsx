import { ArrowRight, Check, MapPin, Phone, Search, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { ServiceImage } from '../components/ServiceImage.tsx';
import type { AppRoute } from '../components/Navbar.tsx';
import { ASSET_IMAGES } from '../lib/images.ts';
import type {
  GarmentCatalogItem,
  PricingMatrix,
  ServiceCatalogItem,
  ServiceId,
  StoreSettings,
} from '../types/freshdrop.ts';

interface HomePageProps {
  services: ServiceCatalogItem[];
  garments: GarmentCatalogItem[];
  pricingMatrix: PricingMatrix;
  settings: StoreSettings;
  onStartBooking: (serviceId?: ServiceId) => void;
  onNavigate: (route: AppRoute) => void;
  onTrackOrder: (orderId: string) => void;
}

const TESTIMONIALS = [
  {
    name: 'Dr. Kavitha Subramanian',
    role: 'Associate Professor, SVIMS Tirupati',
    quote:
      'Before FreshDrop, coordinating ironing for 12 weekly work sarees and crisp lab coats took hours every weekend. Now a Rapido Captain collects everything from SV Nagar in 20 minutes and every piece comes back spotless.',
  },
  {
    name: 'Karthikeya Varma',
    role: 'Branch Manager, HDFC Bank Renigunta Road',
    quote:
      'Transparent per-garment rates without hidden surge fees. Their Dry Cleaning and Wash & Iron tracking timeline lets me see exactly when my suits reach the Korlagunta hub and when they are ready for evening pickup.',
  },
  {
    name: 'Meenakshi Sundaram',
    role: 'Resident, Balaji Colony, Tirupati',
    quote:
      'We used Premium Garment Care for two Kanjeevaram silk sarees ahead of a family wedding. They arrived neatly tissue-wrapped with zero colour bleed and exact GST billing.',
  },
];

export function HomePage({
  services,
  garments,
  pricingMatrix,
  settings,
  onStartBooking,
  onNavigate,
  onTrackOrder,
}: HomePageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [pickupImgFailed, setPickupImgFailed] = useState(false);
  const [quickTrackId, setQuickTrackId] = useState('FD-2026-001');

  const activeServices = services.filter((s) => s.active);

  return (
    <div className="bg-white">
      {/* 1. Editorial Hero Section */}
      <section className="border-b border-slate-200 bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <span>Premium Laundry &amp; Garment Care</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Korlagunta, Tirupati, Andhra Pradesh</span>
                </span>
              </div>

              <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl text-balance leading-[1.1]">
                Your Laundry, Our Responsibility.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Book laundry, steam ironing, and dry cleaning right from your home in Tirupati. We
                collect your clothes via Rapido Captains to our Korlagunta Hub and care for every
                garment with transparent per-piece pricing.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onStartBooking()}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                >
                  <span>Book Laundry Pickup</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('pricing')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <span>View 25-Garment Rate Card</span>
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (quickTrackId.trim()) onTrackOrder(quickTrackId.trim());
                }}
                className="mt-8 flex max-w-md items-center gap-2 rounded-lg border border-slate-200 bg-white p-1.5"
              >
                <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <input
                  type="text"
                  value={quickTrackId}
                  onChange={(e) => setQuickTrackId(e.target.value)}
                  placeholder="Enter Order ID (e.g. FD-2026-001)"
                  aria-label="Order ID for live tracking"
                  className="w-full bg-transparent px-2 py-1.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  Track Order
                </button>
              </form>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src={ASSET_IMAGES.hero}
                    alt="Freshly pressed white cotton shirts hanging inside FreshDrop Laundry Korlagunta Hub"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-100 p-8 text-center">
                    <ShieldCheck className="h-12 w-12 text-emerald-600" />
                    <p className="mt-3 font-display text-lg font-semibold text-slate-900">
                      Korlagunta Laundry Hub
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Calibrated steam ironing, wash &amp; fold, and delicate silk care.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width 4-column overview strip below Hero */}
          <div className="mt-10 grid grid-cols-1 gap-4 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="font-display text-sm font-semibold text-slate-900">Home pickup via Rapido</p>
              <p className="mt-1 text-sm text-slate-600">
                Single one-way doorstep pickup directly to our Korlagunta hub.
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-slate-900">5 core garment services</p>
              <p className="mt-1 text-sm text-slate-600">
                Ironing, Wash &amp; Fold, Dry Cleaning, Wash &amp; Iron, and Premium Care.
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-slate-900">Easy 8-stage tracking</p>
              <p className="mt-1 text-sm text-slate-600">
                Verified captain assignment, shop intake, processing, and return ready alerts.
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-slate-900">GST-compliant billing</p>
              <p className="mt-1 text-sm text-slate-600">
                Per-piece pricing starting from ₹15 with instant downloadable tax invoices.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Five Core Laundry Services */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-emerald-700">01. Core Garment Care</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Five specialized laundry services for everyday and delicate fabrics
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
          >
            <span>Compare full garment rates</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {activeServices.map((service, idx) => (
            <article
              key={service.id}
              className={`group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 ${
                idx === 3 ? 'sm:col-span-2 lg:col-span-1' : ''
              }`}
            >
              <ServiceImage serviceId={service.id} serviceName={service.name} />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                  <span>{service.turnaround} turnaround</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    From ₹{service.startingPrice}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-slate-900">{service.name}</h3>
                <p className="mt-1 text-sm font-medium text-slate-700">{service.tagline}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{service.description}</p>

                <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  {service.careHighlights.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-2">
                  <button
                    type="button"
                    onClick={() => onStartBooking(service.id)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-emerald-600 hover:bg-emerald-600 hover:text-white cursor-pointer"
                  >
                    <span>Book {service.name}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Transparent Garment Pricing Matrix */}
      <section className="border-y border-slate-200 bg-slate-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-emerald-700">02. Transparent Rate Card</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Standardized per-garment pricing with zero hidden weight surprises
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              All prices below reflect live Korlagunta Hub rates before {settings.gstRate}% GST. Minimum
              laundry order ₹{settings.minOrderAmount}.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3.5">Garment</th>
                  {services.map((s) => (
                    <th key={s.id} className="px-5 py-3.5 text-right">
                      {s.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {garments.map((garment) => (
                  <tr key={garment.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {garment.name}
                      <span className="ml-2 text-xs font-normal text-slate-400">{garment.unitLabel}</span>
                    </td>
                    {services.map((svc) => (
                      <td
                        key={svc.id}
                        className={`px-5 py-3.5 text-right font-mono tabular-nums ${
                          svc.active ? 'text-slate-900' : 'text-slate-400 line-through'
                        }`}
                      >
                        ₹{pricingMatrix[garment.id][svc.id]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. How It Works & Rapido Pickup Explanation */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              {!pickupImgFailed ? (
                <img
                  src={ASSET_IMAGES.pickup}
                  alt="Prepared laundry pickup bag at doorstep ready for Rapido Captain collection"
                  referrerPolicy="no-referrer"
                  onError={() => setPickupImgFailed(true)}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 p-8 text-center text-sm text-slate-600">
                  Doorstep Pickup to Korlagunta Hub
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-emerald-700">03. How Pickup &amp; Handoff Works</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              One-way Rapido Captain pickup straight to our Korlagunta Hub
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              We separate laundry charges from courier transit so you never pay marked-up delivery
              commissions. One customer booking triggers a single one-way Rapido pickup from your home
              to Korlagunta Laundry Hub. Once pressed and packed, collect your order directly from our
              store desk.
            </p>

            <div className="mt-8 space-y-6 border-t border-slate-200 pt-6">
              <div className="flex gap-4">
                <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">01</span>
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Complete the 10-step booking &amp; pay laundry bill
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Pick your service, garment count, care preferences, and pickup slot. Settle your
                    GST-itemized FreshDrop laundry bill securely online or at the hub.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">02</span>
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Launch Rapido pickup to Korlagunta Hub
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Copy your pickup address and our Korlagunta Hub destination in one tap, initiate
                    your Rapido ride, and pay the Rapido fare directly to the Captain.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">03</span>
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Track all 8 laundry stages &amp; collect ready garments
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Follow verified Captain assignment, hub check-in, processing, and steam ironing
                    completion in real time until ready at the Korlagunta counter.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Customer Testimonials */}
      <section className="border-t border-slate-200 bg-slate-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-emerald-700">04. Tirupati Customers</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Trusted across SV Nagar, Balaji Colony, and Korlagunta
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <blockquote
                key={item.name}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
              >
                <p className="text-sm leading-relaxed text-slate-700">“{item.quote}”</p>
                <footer className="mt-5 border-t border-slate-100 pt-4">
                  <p className="font-display text-sm font-semibold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Quiet Contact & Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-display text-lg font-bold text-slate-900">FreshDrop Laundry</p>
              <p className="mt-2 max-w-sm text-sm text-slate-600">{settings.hubAddress}</p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Phone className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>{settings.hubPhone}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{settings.operatingHours}</span>
              </div>
            </div>
            <div className="md:col-span-4">
              <p className="text-xs font-semibold text-slate-900">Quick Links</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-slate-600">
                <button type="button" onClick={() => onStartBooking()} className="text-left hover:text-slate-900 cursor-pointer">
                  Book Laundry Pickup
                </button>
                <button type="button" onClick={() => onNavigate('tracking')} className="text-left hover:text-slate-900 cursor-pointer">
                  Live Order Tracking
                </button>
                <button type="button" onClick={() => onNavigate('pricing')} className="text-left hover:text-slate-900 cursor-pointer">
                  Services &amp; Pricing
                </button>
                <button type="button" onClick={() => onNavigate('orders')} className="text-left hover:text-slate-900 cursor-pointer">
                  My Orders &amp; Invoices
                </button>
                <button type="button" onClick={() => onNavigate('contact')} className="text-left hover:text-slate-900 cursor-pointer">
                  Contact Support
                </button>
                <button type="button" onClick={() => onNavigate('admin')} className="text-left hover:text-slate-900 cursor-pointer">
                  Admin Dashboard
                </button>
              </div>
            </div>
            <div className="md:col-span-3 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-900">Tax &amp; Hub Details</p>
                <p className="mt-2 font-mono text-xs text-slate-500">GSTIN: {settings.gstin}</p>
                <p className="mt-1 font-mono text-xs text-slate-500">SAC Code: {settings.sacCode}</p>
              </div>
              <p className="mt-6 text-xs text-slate-400">
                © 2026 FreshDrop Laundry, Tirupati.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

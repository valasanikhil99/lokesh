import { ArrowRight, Check, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { ServiceImage } from '../components/ServiceImage.tsx';
import type {
  GarmentCatalogItem,
  GarmentId,
  PricingMatrix,
  ServiceCatalogItem,
  ServiceId,
  StoreSettings,
} from '../types/freshdrop.ts';

interface PricingPageProps {
  services: ServiceCatalogItem[];
  garments: GarmentCatalogItem[];
  pricingMatrix: PricingMatrix;
  settings: StoreSettings;
  onBookWithSelection: (serviceId: ServiceId, quantities: Partial<Record<GarmentId, number>>) => void;
}

export function PricingPage({
  services,
  garments,
  pricingMatrix,
  settings,
  onBookWithSelection,
}: PricingPageProps) {
  const activeServices = services.filter((s) => s.active);
  const [selectedService, setSelectedService] = useState<ServiceId>(activeServices[0]?.id ?? 'wash_iron');
  const [counts, setCounts] = useState<Record<GarmentId, number>>({
    shirt: 4,
    trousers: 2,
    suit: 0,
    saree: 0,
    bedsheet: 1,
  });

  const adjustCount = (id: GarmentId, delta: number) => {
    setCounts((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(50, (prev[id] ?? 0) + delta)),
    }));
  };

  const subtotal = garments.reduce(
    (sum, g) => sum + (counts[g.id] ?? 0) * pricingMatrix[g.id][selectedService],
    0,
  );
  const gst = Number(((subtotal * settings.gstRate) / 100).toFixed(2));
  const total = Number((subtotal + gst).toFixed(2));

  return (
    <div className="bg-slate-50/50 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-emerald-700">Services &amp; Transparent Pricing</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
            Per-garment care rates across all five FreshDrop services
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Select garments below to calculate your exact laundry total including {settings.gstRate}% GST
            (CGST {settings.gstRate / 2}% + SGST {settings.gstRate / 2}%). Minimum order amount is ₹
            {settings.minOrderAmount}.
          </p>
        </div>

        {/* Interactive Estimator + Rate Matrix Split */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Full 25-Price Garment Matrix
                </h2>
              </div>
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-6 py-3">Garment</th>
                    {services.map((s) => (
                      <th key={s.id} className="px-4 py-3 text-right">
                        {s.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {garments.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        {g.name}
                        <span className="ml-2 text-xs text-slate-400">{g.unitLabel}</span>
                      </td>
                      {services.map((s) => (
                        <td
                          key={s.id}
                          className={`px-4 py-3.5 text-right font-mono tabular-nums ${
                            s.id === selectedService
                              ? 'bg-emerald-50/60 font-semibold text-emerald-800'
                              : 'text-slate-800'
                          } ${!s.active ? 'opacity-40 line-through' : ''}`}
                        >
                          ₹{pricingMatrix[g.id][s.id]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">Quick Cost Estimator</h2>
              <p className="mt-1 text-xs text-slate-500">
                Choose a service and garment counts to start a pre-filled booking.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {activeServices.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => setSelectedService(svc.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selectedService === svc.id
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {svc.name}
                  </button>
                ))}
              </div>

              <div className="mt-5 divide-y divide-slate-100 border-y border-slate-200">
                {garments.map((g) => {
                  const unit = pricingMatrix[g.id][selectedService];
                  const q = counts[g.id] ?? 0;
                  return (
                    <div key={g.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{g.name}</p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">₹{unit} / pc</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => adjustCount(g.id, -1)}
                          aria-label={`Decrease ${g.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-sm font-semibold tabular-nums">
                          {q}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustCount(g.id, 1)}
                          aria-label={`Increase ${g.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Laundry Subtotal</span>
                  <span className="font-mono tabular-nums">₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST ({settings.gstRate}%)</span>
                  <span className="font-mono tabular-nums">₹{gst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-base font-bold text-slate-900">
                  <span>Estimated Laundry Total</span>
                  <span className="font-mono tabular-nums">₹{total.toFixed(2)}</span>
                </div>
                <p className="text-xs text-slate-500">
                  Rapido pickup fare (~₹35–₹55 within Tirupati) is paid directly to the Rapido Captain.
                </p>
              </div>

              <button
                type="button"
                disabled={subtotal < settings.minOrderAmount}
                onClick={() => onBookWithSelection(selectedService, counts)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
              >
                <span>
                  {subtotal < settings.minOrderAmount
                    ? `Minimum Order ₹${settings.minOrderAmount}`
                    : 'Continue to 10-Step Booking'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Service Details Grid */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((svc) => (
            <div key={svc.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <ServiceImage serviceId={svc.id} serviceName={svc.name} />
              <div className="p-6">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{svc.active ? 'Available' : 'Currently Paused'}</span>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    From ₹{svc.startingPrice}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-slate-900">{svc.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{svc.description}</p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  {svc.careHighlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

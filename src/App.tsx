import { useEffect, useState } from 'react';
import { Navbar, type AppRoute } from './components/Navbar.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { BookingWizardPage } from './pages/BookingWizardPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { CustomerAccountPage } from './pages/CustomerAccountPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PricingPage } from './pages/PricingPage.tsx';
import { TrackingPage } from './pages/TrackingPage.tsx';
import type {
  GarmentCatalogItem,
  GarmentId,
  OrderRecord,
  PricingMatrix,
  ServiceCatalogItem,
  ServiceId,
  StoreSettings,
} from './types/freshdrop.ts';

interface CatalogState {
  services: ServiceCatalogItem[];
  garments: GarmentCatalogItem[];
  pricingMatrix: PricingMatrix;
  settings: StoreSettings;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [catalog, setCatalog] = useState<CatalogState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [bookingPrefill, setBookingPrefill] = useState<{
    key: number;
    serviceId?: ServiceId;
    quantities?: Partial<Record<GarmentId, number>>;
    address?: string;
  }>({ key: 0 });

  const [trackingOrderId, setTrackingOrderId] = useState<string>('FD-2026-001');
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/catalog')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load FreshDrop catalog');
        return res.json();
      })
      .then((data) => {
        setCatalog({
          services: data.services,
          garments: data.garments,
          pricingMatrix: data.pricingMatrix,
          settings: data.settings,
        });
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Service unavailable');
      });
  }, []);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartBooking = (
    serviceId?: ServiceId,
    quantities?: Partial<Record<GarmentId, number>>,
    address?: string,
  ) => {
    setBookingPrefill({
      key: Date.now(),
      serviceId,
      quantities,
      address,
    });
    navigate('booking');
  };

  const handleTrackOrder = (orderId: string) => {
    setTrackingOrderId(orderId);
    navigate('tracking');
  };

  const handleOrderCreated = (_order: OrderRecord, newCustomerToken?: string) => {
    if (newCustomerToken && !customerToken) {
      setCustomerToken(newCustomerToken);
    }
  };

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center">
          <p className="font-display text-lg font-bold text-slate-900">FreshDrop Laundry</p>
          <p className="mt-2 text-sm text-rose-700">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <p className="font-display text-lg font-bold text-slate-900">FreshDrop Laundry</p>
          <p className="mt-1 text-xs text-slate-500">Loading Tirupati garment care catalog...</p>
        </div>
      </div>
    );
  }

  if (route === 'admin') {
    return (
      <AdminDashboardPage
        adminToken={adminToken}
        onSetAdminToken={setAdminToken}
        services={catalog.services}
        garments={catalog.garments}
        pricingMatrix={catalog.pricingMatrix}
        settings={catalog.settings}
        onCatalogUpdated={(services, pricingMatrix, settings) =>
          setCatalog((prev) => (prev ? { ...prev, services, pricingMatrix, settings } : prev))
        }
        onExitAdmin={() => navigate('home')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar activeRoute={route} onNavigate={navigate} />

      <main>
        {route === 'home' && (
          <HomePage
            services={catalog.services}
            garments={catalog.garments}
            pricingMatrix={catalog.pricingMatrix}
            settings={catalog.settings}
            onStartBooking={(serviceId) => handleStartBooking(serviceId)}
            onNavigate={navigate}
            onTrackOrder={handleTrackOrder}
          />
        )}

        {route === 'pricing' && (
          <PricingPage
            services={catalog.services}
            garments={catalog.garments}
            pricingMatrix={catalog.pricingMatrix}
            settings={catalog.settings}
            onBookWithSelection={(serviceId, quantities) =>
              handleStartBooking(serviceId, quantities)
            }
          />
        )}

        {route === 'booking' && (
          <BookingWizardPage
            key={bookingPrefill.key}
            services={catalog.services}
            garments={catalog.garments}
            pricingMatrix={catalog.pricingMatrix}
            settings={catalog.settings}
            initialServiceId={bookingPrefill.serviceId}
            initialQuantities={bookingPrefill.quantities}
            initialAddress={bookingPrefill.address}
            onOrderCreated={handleOrderCreated}
            onTrackOrder={handleTrackOrder}
          />
        )}

        {route === 'tracking' && (
          <TrackingPage initialOrderId={trackingOrderId} settings={catalog.settings} />
        )}

        {route === 'orders' && (
          <CustomerAccountPage
            customerToken={customerToken}
            onSetCustomerToken={setCustomerToken}
            onTrackOrder={handleTrackOrder}
            onReorder={(serviceId, quantities, address) =>
              handleStartBooking(serviceId, quantities, address)
            }
          />
        )}

        {route === 'contact' && <ContactPage settings={catalog.settings} />}
      </main>
    </div>
  );
}

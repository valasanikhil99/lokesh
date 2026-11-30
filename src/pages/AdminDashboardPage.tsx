import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileBarChart,
  Lock,
  LogOut,
  Menu,
  Package,
  Search,
  Settings as SettingsIcon,
  Shield,
  Sliders,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import type {
  AdminOverviewResponse,
  CustomerProfile,
  GarmentCatalogItem,
  OrderRecord,
  OrderStage,
  PricingMatrix,
  ServiceCatalogItem,
  StaffMember,
  StoreSettings,
  SupportTicket,
} from '../types/freshdrop.ts';

type AdminModule =
  | 'orders'
  | 'dispatch'
  | 'pricing'
  | 'customers'
  | 'payments'
  | 'reports'
  | 'settings'
  | 'staff';

interface AdminDashboardPageProps {
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  services: ServiceCatalogItem[];
  garments: GarmentCatalogItem[];
  pricingMatrix: PricingMatrix;
  settings: StoreSettings;
  onCatalogUpdated: (
    services: ServiceCatalogItem[],
    pricingMatrix: PricingMatrix,
    settings: StoreSettings,
  ) => void;
  onExitAdmin: () => void;
}

interface DirectoryCustomer extends CustomerProfile {
  orderCount: number;
  totalSpent: number;
  lastOrderId: string | null;
  orderIds: string[];
}

const ADMIN_NAV: Array<{ id: AdminModule; label: string; icon: typeof Package }> = [
  { id: 'orders', label: 'Order management', icon: Package },
  { id: 'dispatch', label: 'Rapido dispatch', icon: Truck },
  { id: 'pricing', label: 'Price manager', icon: Sliders },
  { id: 'customers', label: 'Customer directory', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'reports', label: 'Reports', icon: FileBarChart },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
  { id: 'staff', label: 'Staff & access', icon: Shield },
];

export function AdminDashboardPage({
  adminToken,
  onSetAdminToken,
  services,
  garments,
  pricingMatrix,
  settings,
  onCatalogUpdated,
  onExitAdmin,
}: AdminDashboardPageProps) {
  const [authStatus, setAuthStatus] = useState<{ configured: boolean; envManaged: boolean } | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [module, setModule] = useState<AdminModule>('orders');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<DirectoryCustomer[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Orders filter & detail inspector
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [stageSelect, setStageSelect] = useState<OrderStage>(1);
  const [stageNote, setStageNote] = useState('');
  const [staffNoteInput, setStaffNoteInput] = useState('');

  // Dispatch manual fallback
  const [dispatchOrderId, setDispatchOrderId] = useState<string>('FD-2026-002');
  const [dRef, setDRef] = useState('');
  const [dStatus, setDStatus] = useState<OrderRecord['dispatch']['bookingStatus']>('Captain Assigned');
  const [dCaptainName, setDCaptainName] = useState('');
  const [dCaptainVehicle, setDCaptainVehicle] = useState('');
  const [dCaptainPhone, setDCaptainPhone] = useState('');
  const [dCaptainVerified, setDCaptainVerified] = useState(false);
  const [dTrackingUrl, setDTrackingUrl] = useState('');
  const [dFare, setDFare] = useState(42);
  const [dPayer, setDPayer] = useState<'Customer Direct' | 'FreshDrop Subsidized'>('Customer Direct');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Price manager draft state
  const [draftMatrix, setDraftMatrix] = useState<PricingMatrix>(() => structuredClone(pricingMatrix));
  const [draftServices, setDraftServices] = useState<ServiceCatalogItem[]>(() => structuredClone(services));
  const [draftGst, setDraftGst] = useState<number>(settings.gstRate);
  const [draftMinOrder, setDraftMinOrder] = useState<number>(settings.minOrderAmount);

  // Directory search
  const [custSearch, setCustSearch] = useState('');

  // Payments tab
  const [paymentLedgerTab, setPaymentLedgerTab] = useState<'laundry' | 'transport'>('laundry');

  // Settings & Staff forms
  const [hubPhone, setHubPhone] = useState(settings.hubPhone);
  const [hubEmail, setHubEmail] = useState(settings.hubEmail);
  const [operatingHours, setOperatingHours] = useState(settings.operatingHours);
  const [rapidoConfigured, setRapidoConfigured] = useState(settings.rapidoProviderConfigured);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'Administrator' | 'Hub Operator' | 'Quality Desk'>('Hub Operator');
  const [newStaffPhone, setNewStaffPhone] = useState('');

  useEffect(() => {
    setDraftMatrix(structuredClone(pricingMatrix));
    setDraftServices(structuredClone(services));
    setDraftGst(settings.gstRate);
    setDraftMinOrder(settings.minOrderAmount);
  }, [pricingMatrix, services, settings]);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((d) => setAuthStatus(d))
      .catch(() => setAuthStatus({ configured: false, envManaged: false }));
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadAllAdminData = useCallback(
    async (token: string) => {
      setLoadingData(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [ovRes, ordRes, custRes, tktRes, stfRes] = await Promise.all([
          fetch('/api/admin/overview', { headers }),
          fetch('/api/admin/orders', { headers }),
          fetch('/api/admin/customers', { headers }),
          fetch('/api/admin/tickets', { headers }),
          fetch('/api/admin/staff', { headers }),
        ]);

        if (ovRes.status === 401 || ordRes.status === 401) {
          onSetAdminToken(null);
          return;
        }

        const [ovData, ordData, custData, tktData, stfData] = await Promise.all([
          ovRes.json(),
          ordRes.json(),
          custRes.json(),
          tktRes.json(),
          stfRes.json(),
        ]);

        setOverview(ovData);
        setOrders(ordData.orders || []);
        setCustomers(custData.customers || []);
        setTickets(tktData.tickets || []);
        setStaff(stfData.staff || []);
      } finally {
        setLoadingData(false);
      }
    },
    [onSetAdminToken],
  );

  useEffect(() => {
    if (adminToken) {
      loadAllAdminData(adminToken);
    }
  }, [adminToken, loadAllAdminData]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  );

  const dispatchOrder = useMemo(
    () => orders.find((o) => o.id === dispatchOrderId) ?? orders[0] ?? null,
    [orders, dispatchOrderId],
  );

  useEffect(() => {
    if (selectedOrder) {
      setStageSelect(selectedOrder.currentStage);
      setStageNote('');
    }
  }, [selectedOrder]);

  useEffect(() => {
    if (dispatchOrder) {
      setDRef(dispatchOrder.dispatch.rapidoRef || '');
      setDStatus(dispatchOrder.dispatch.bookingStatus);
      setDCaptainName(dispatchOrder.dispatch.captainName || '');
      setDCaptainVehicle(dispatchOrder.dispatch.captainVehicle || '');
      setDCaptainPhone(dispatchOrder.dispatch.captainPhone || '');
      setDCaptainVerified(dispatchOrder.dispatch.captainVerified);
      setDTrackingUrl(dispatchOrder.dispatch.trackingUrl || '');
      setDFare(dispatchOrder.dispatch.estimatedRapidoFare);
      setDPayer(dispatchOrder.transportPayment.payer);
    }
  }, [dispatchOrder]);

  const handleAdminAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authStatus?.configured) {
      if (passcodeInput.length < 6) {
        setAuthError('Choose a passcode of at least 6 characters.');
        return;
      }
      if (passcodeInput !== confirmPasscode) {
        setAuthError('Passcodes do not match.');
        return;
      }
    }
    setAuthLoading(true);
    try {
      const endpoint = authStatus?.configured ? '/api/admin/auth/login' : '/api/admin/auth/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');
      onSetAdminToken(data.token);
      setPasscodeInput('');
      setConfirmPasscode('');
      setAuthStatus((prev) => (prev ? { ...prev, configured: true } : prev));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateOrderStage = async (cancel = false) => {
    if (!adminToken || !selectedOrder) return;
    const res = await fetch(`/api/admin/orders/${selectedOrder.id}/stage`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ stage: stageSelect, note: stageNote, cancel }),
    });
    if (res.ok) {
      showToast(cancel ? `Order ${selectedOrder.id} cancelled.` : `Order ${selectedOrder.id} updated to Stage ${stageSelect}.`);
      setStageNote('');
      loadAllAdminData(adminToken);
    }
  };

  const handleAddStaffNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken || !selectedOrder || !staffNoteInput.trim()) return;
    const res = await fetch(`/api/admin/orders/${selectedOrder.id}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ note: staffNoteInput }),
    });
    if (res.ok) {
      setStaffNoteInput('');
      showToast('Staff note saved to order record.');
      loadAllAdminData(adminToken);
    }
  };

  const handleSaveDispatch = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken || !dispatchOrder) return;
    const res = await fetch(`/api/admin/orders/${dispatchOrder.id}/dispatch`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        rapidoRef: dRef,
        bookingStatus: dStatus,
        captainName: dCaptainName,
        captainVehicle: dCaptainVehicle,
        captainPhone: dCaptainPhone,
        captainVerified: dCaptainVerified,
        trackingUrl: dTrackingUrl,
        estimatedRapidoFare: dFare,
        payer: dPayer,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Failed to update Rapido dispatch.');
      return;
    }
    showToast(`Rapido dispatch saved for ${dispatchOrder.id}.`);
    loadAllAdminData(adminToken);
  };

  const handleSavePricing = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/pricing', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        pricingMatrix: draftMatrix,
        services: draftServices.map((s) => ({ id: s.id, active: s.active })),
        gstRate: draftGst,
        minOrderAmount: draftMinOrder,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      onCatalogUpdated(data.services, data.pricingMatrix, data.settings);
      showToast('Price matrix, service status, and GST settings updated.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        hubPhone,
        hubEmail,
        operatingHours,
        rapidoProviderConfigured: rapidoConfigured,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      onCatalogUpdated(services, pricingMatrix, data.settings);
      showToast('Hub and Rapido integration settings saved.');
      loadAllAdminData(adminToken);
    }
  };

  const handleAddStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/staff', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: newStaffName, role: newStaffRole, phone: newStaffPhone }),
    });
    if (res.ok) {
      setNewStaffName('');
      setNewStaffPhone('');
      showToast('Staff member added.');
      loadAllAdminData(adminToken);
    }
  };

  const handleTicketStatus = async (ticketId: string, status: SupportTicket['status']) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Ticket ${ticketId} marked as ${status}.`);
      loadAllAdminData(adminToken);
    }
  };

  const copyDispatchField = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast('Unable to copy automatically; select text to copy.');
    }
  };

  const exportOrdersCsv = () => {
    const header = ['OrderID', 'ShortCode', 'Customer', 'Phone', 'Service', 'Subtotal', 'GST', 'Total', 'Status', 'Stage', 'RapidoRef'];
    const rows = orders.map((o) => [
      o.id,
      o.shortCode,
      `"${o.customerName}"`,
      o.customerPhone,
      `"${o.serviceName}"`,
      o.subtotal,
      o.gstAmount,
      o.totalAmount,
      o.status,
      o.currentStage,
      o.dispatch.rapidoRef || '',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `freshdrop-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Admin Authentication Gate
  if (!adminToken) {
    const isClaimFlow = authStatus && !authStatus.configured;
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-12">
        <div className="mx-auto max-w-md px-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2 text-emerald-700">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-semibold">Administrator Access Only</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
              {isClaimFlow ? 'Claim FreshDrop Admin Passcode' : 'FreshDrop Admin Sign In'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {isClaimFlow
                ? 'Set the administrator passcode for this workspace to access Order Management, Rapido Dispatch, Price Manager, and Customer Directory.'
                : 'Enter your administrator passcode to unlock the Korlagunta Hub operations suite.'}
            </p>

            {authError && (
              <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                {authError}
              </div>
            )}

            <form onSubmit={handleAdminAuth} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-pass" className="block text-sm font-medium text-slate-900">
                  {isClaimFlow ? 'Create Administrator Passcode' : 'Administrator Passcode'}
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {isClaimFlow && (
                <div>
                  <label htmlFor="admin-pass-confirm" className="block text-sm font-medium text-slate-900">
                    Confirm Passcode
                  </label>
                  <input
                    id="admin-pass-confirm"
                    type="password"
                    required
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                {authLoading
                  ? 'Verifying...'
                  : isClaimFlow
                  ? 'Set Passcode & Open Admin Suite'
                  : 'Unlock Admin Suite'}
              </button>
            </form>

            <button
              type="button"
              onClick={onExitAdmin}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Customer Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = statusFilter === 'All' || o.status === statusFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      o.id.toLowerCase().includes(q) ||
      o.shortCode.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const filteredCustomers = customers.filter((c) => {
    const q = custSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q) ||
      c.orderIds.some((oid) => oid.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Sidebar Navigation (260px) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="border-b border-slate-200 px-6 py-5">
          <p className="font-display text-base font-bold text-slate-900">FreshDrop Admin</p>
          <p className="mt-0.5 text-xs text-slate-500">Administrator · Korlagunta Hub</p>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin Modules">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = module === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setModule(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-600' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-2">
          <button
            type="button"
            onClick={onExitAdmin}
            className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Customer Storefront</span>
          </button>
          <button
            type="button"
            onClick={() => onSetAdminToken(null)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lock Admin Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {/* Top Bar inside Admin */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label="Toggle admin menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <p className="text-xs text-slate-500">
                FreshDrop Admin /{' '}
                <span className="font-medium text-slate-900">
                  {ADMIN_NAV.find((n) => n.id === module)?.label}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportOrdersCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-b border-slate-200 bg-white p-3 lg:hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {ADMIN_NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setModule(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                    module === item.id ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          {toast && (
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{toast}</span>
            </div>
          )}

          {loadingData && !overview ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
              Loading FreshDrop operations data...
            </div>
          ) : (
            <>
              {/* KPI + Revenue Analytics on Orders & Reports */}
              {(module === 'orders' || module === 'reports') && overview && (
                <div className="space-y-6 mb-8">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Total orders</p>
                      <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {overview.kpis.totalOrders}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {overview.kpis.activeOrdersCount} active · Sample + live
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Laundry revenue</p>
                      <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        ₹{overview.kpis.laundryRevenue.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">FreshDrop garment care ledger</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Rapido expenses</p>
                      <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        ₹{overview.kpis.rapidoExpenses.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {overview.kpis.rapidoExpenses === 0
                          ? 'Customer direct fare (Separate)'
                          : 'Hub-subsidized pickups'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Operating profit</p>
                      <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        ₹{overview.kpis.operatingProfit.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {overview.kpis.operatingProfit === 0
                          ? 'Awaiting cost data'
                          : 'Net after hub transit subsidy'}
                      </p>
                    </div>
                  </div>

                  {/* Weekly Revenue Analytics SVG Chart */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base font-bold text-slate-900">
                          Revenue analytics
                        </h2>
                        <p className="text-xs text-slate-500">
                          Illustrative weekly laundry revenue in rupees (Mon–Sun).
                        </p>
                      </div>
                      <span className="font-mono text-xs text-emerald-700">₹0 – ₹10K Scale</span>
                    </div>

                    <div className="mt-6">
                      <div className="flex items-end gap-4">
                        <div className="flex h-44 flex-col justify-between text-right font-mono text-[11px] text-slate-400 tabular-nums">
                          <span>₹10K</span>
                          <span>₹7.5K</span>
                          <span>₹5K</span>
                          <span>₹2.5K</span>
                          <span>₹0</span>
                        </div>
                        <div className="grid flex-1 grid-cols-7 items-end gap-3 border-b border-l border-slate-200 px-3 pt-2 h-44">
                          {overview.weeklyRevenue.map((point) => {
                            const pct = Math.min(100, Math.round((point.revenue / 10000) * 100));
                            return (
                              <div key={point.day} className="group flex h-full flex-col items-center justify-end gap-1.5">
                                <span className="font-mono text-[10px] text-slate-500 opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                                  ₹{point.revenue.toLocaleString('en-IN')}
                                </span>
                                <div
                                  style={{ height: `${pct}%` }}
                                  className="w-full max-w-[44px] rounded-t-md bg-emerald-600 transition-colors group-hover:bg-emerald-700"
                                  title={`${point.day}: ₹${point.revenue.toLocaleString('en-IN')} (${point.orders} orders)`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div className="ml-10 mt-2 grid grid-cols-7 gap-3 px-3 text-center text-xs font-medium text-slate-600">
                        {overview.weeklyRevenue.map((point) => (
                          <span key={point.day}>{point.day}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 1: ORDER MANAGEMENT */}
              {module === 'orders' && (
                <div className="rounded-xl border border-slate-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-5">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Admin Order Management
                      </h2>
                      <p className="text-xs text-slate-500">
                        Click any order row to inspect garments, payments, Rapido captain details, and
                        event history.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <input
                          type="text"
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                          placeholder="Search FD001, Rahul..."
                          className="rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        aria-label="Filter order status"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Pickup">Pickup</option>
                        <option value="Processing">Processing</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="px-5 py-3">Order ID</th>
                          <th className="px-5 py-3">Customer</th>
                          <th className="px-5 py-3">Service</th>
                          <th className="px-5 py-3">Stage</th>
                          <th className="px-5 py-3 text-right">Amount</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3 text-right">Record</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredOrders.map((o) => (
                          <tr
                            key={o.id}
                            onClick={() => setSelectedOrderId(o.id)}
                            className="cursor-pointer hover:bg-slate-50/80"
                          >
                            <td className="px-5 py-3.5 font-mono font-semibold text-slate-900">
                              {o.shortCode}
                              <span className="ml-2 text-xs font-normal text-slate-400">{o.id}</span>
                            </td>
                            <td className="px-5 py-3.5">
                              <p className="font-medium text-slate-900">{o.customerName}</p>
                              <p className="font-mono text-xs text-slate-500">{o.customerPhone}</p>
                            </td>
                            <td className="px-5 py-3.5 text-slate-700">{o.serviceName}</td>
                            <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                              {o.currentStage} / 8
                            </td>
                            <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                              ₹{o.totalAmount.toFixed(0)}
                            </td>
                            <td className="px-5 py-3.5">
                              <StatusLabel status={o.status} />
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedOrderId(o.id);
                                }}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* MODULE 2: RAPIDO DISPATCH MANAGEMENT */}
              {module === 'dispatch' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-6 lg:col-span-5">
                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-base font-bold text-slate-900">
                          Rapido Integration
                        </h2>
                        <span className="font-mono text-xs text-amber-700">
                          {settings.rapidoProviderConfigured
                            ? 'API Connected'
                            : 'Awaiting API credentials'}
                        </span>
                      </div>
                      <table className="mt-4 w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                            <th className="py-2 pl-2">Configuration</th>
                            <th className="py-2 pr-2 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {overview?.rapidoIntegrationStatus.map((row) => (
                            <tr key={row.configuration}>
                              <td className="py-2.5 pl-2 font-medium text-slate-800">
                                {row.configuration}
                              </td>
                              <td className="py-2.5 pr-2 text-right font-mono text-slate-500">
                                {row.status}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Select Order for Manual Dispatch
                      </h3>
                      <div className="mt-3 space-y-2">
                        {orders.map((o) => (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => setDispatchOrderId(o.id)}
                            className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs cursor-pointer ${
                              dispatchOrder?.id === o.id
                                ? 'border-emerald-600 bg-emerald-50/70'
                                : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div>
                              <p className="font-mono font-semibold text-slate-900">
                                {o.id} · {o.customerName}
                              </p>
                              <p className="mt-0.5 text-slate-500">{o.dispatch.bookingStatus}</p>
                            </div>
                            <span className="font-mono text-[11px] text-slate-600">
                              {o.dispatch.rapidoRef || 'No Ref'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {dispatchOrder && (
                    <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                        <div>
                          <h2 className="font-display text-lg font-bold text-slate-900">
                            Manual Fallback · {dispatchOrder.id}
                          </h2>
                          <p className="text-xs text-slate-500">
                            1-way pickup rule: Customer Home → Korlagunta Laundry Hub
                          </p>
                        </div>
                        <a
                          href="https://www.rapido.bike/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <span>Open Rapido Booking</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>

                      {/* Quick Copy Addresses */}
                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600">Customer Pickup</span>
                            <button
                              type="button"
                              onClick={() => copyDispatchField(dispatchOrder.dispatch.pickupAddress, 'p')}
                              className="inline-flex items-center gap-1 font-medium text-emerald-700 cursor-pointer"
                            >
                              {copiedKey === 'p' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                              <span>{copiedKey === 'p' ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                          <p className="mt-1 text-slate-800">{dispatchOrder.dispatch.pickupAddress}</p>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600">Korlagunta Hub Destination</span>
                            <button
                              type="button"
                              onClick={() => copyDispatchField(dispatchOrder.dispatch.destinationAddress, 'h')}
                              className="inline-flex items-center gap-1 font-medium text-emerald-700 cursor-pointer"
                            >
                              {copiedKey === 'h' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                              <span>{copiedKey === 'h' ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                          <p className="mt-1 text-slate-800">{dispatchOrder.dispatch.destinationAddress}</p>
                        </div>
                      </div>

                      <form onSubmit={handleSaveDispatch} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Rapido Booking Reference</label>
                          <input
                            type="text"
                            value={dRef}
                            onChange={(e) => setDRef(e.target.value)}
                            placeholder="e.g. RPD-TPT-89012"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Dispatch Status</label>
                          <select
                            value={dStatus}
                            onChange={(e) =>
                              setDStatus(e.target.value as OrderRecord['dispatch']['bookingStatus'])
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                          >
                            <option value="Not Requested">Not Requested</option>
                            <option value="External Redirect Initiated">External Redirect Initiated</option>
                            <option value="Captain Assigned">Captain Assigned</option>
                            <option value="Collected">Collected</option>
                            <option value="Arrived at Hub">Arrived at Hub</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700">Captain Name</label>
                          <input
                            type="text"
                            value={dCaptainName}
                            onChange={(e) => setDCaptainName(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Vehicle Number</label>
                          <input
                            type="text"
                            value={dCaptainVehicle}
                            onChange={(e) => setDCaptainVehicle(e.target.value)}
                            placeholder="AP-03-XX-0000"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Captain Phone</label>
                          <input
                            type="text"
                            value={dCaptainPhone}
                            onChange={(e) => setDCaptainPhone(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Authorized Tracking URL (Optional)</label>
                          <input
                            type="url"
                            value={dTrackingUrl}
                            onChange={(e) => setDTrackingUrl(e.target.value)}
                            placeholder="https://..."
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700">Rapido Fare (₹)</label>
                          <input
                            type="number"
                            min={0}
                            value={dFare}
                            onChange={(e) => setDFare(Number(e.target.value))}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Transport Fare Payer</label>
                          <select
                            value={dPayer}
                            onChange={(e) =>
                              setDPayer(e.target.value as 'Customer Direct' | 'FreshDrop Subsidized')
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                          >
                            <option value="Customer Direct">Customer Direct (Belongs to Rapido)</option>
                            <option value="FreshDrop Subsidized">FreshDrop Subsidized (Hub Expense)</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                          <div>
                            <p className="text-xs font-semibold text-slate-900">Verify Captain Details</p>
                            <p className="text-[11px] text-slate-500">
                              Business rule: Captain name, vehicle &amp; phone only show to customer once verified.
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={dCaptainVerified}
                            onChange={(e) => setDCaptainVerified(e.target.checked)}
                            aria-label="Verify Captain Details"
                            className="h-4 w-4 accent-emerald-600 cursor-pointer"
                          />
                        </div>

                        <div className="sm:col-span-2 flex justify-end">
                          <button
                            type="submit"
                            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            Save Dispatch Update
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* MODULE 3: PRICE MANAGER */}
              {module === 'pricing' && (
                <form onSubmit={handleSavePricing} className="space-y-6">
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Price Manager (25 Garment Rates)
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Edit any garment rate below, activate/deactivate services, and adjust GST or minimum
                      order thresholds.
                    </p>

                    <div className="mt-5 overflow-x-auto">
                      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <th className="px-4 py-3">Garment</th>
                            {draftServices.map((svc) => (
                              <th key={svc.id} className="px-3 py-3 text-right">
                                {svc.name}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {garments.map((g) => (
                            <tr key={g.id}>
                              <td className="px-4 py-3 font-medium text-slate-900">{g.name}</td>
                              {draftServices.map((svc) => (
                                <td key={svc.id} className="px-3 py-2 text-right">
                                  <input
                                    type="number"
                                    min={5}
                                    max={5000}
                                    value={draftMatrix[g.id][svc.id]}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setDraftMatrix((prev) => ({
                                        ...prev,
                                        [g.id]: { ...prev[g.id], [svc.id]: val },
                                      }));
                                    }}
                                    className="w-20 rounded-md border border-slate-300 px-2 py-1 text-right font-mono text-xs tabular-nums focus:border-emerald-600 focus:outline-none"
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2 lg:grid-cols-3">
                      {draftServices.map((svc) => (
                        <label
                          key={svc.id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-xs cursor-pointer"
                        >
                          <span className="font-medium text-slate-900">{svc.name} Active</span>
                          <input
                            type="checkbox"
                            checked={svc.active}
                            onChange={(e) =>
                              setDraftServices((prev) =>
                                prev.map((item) =>
                                  item.id === svc.id ? { ...item, active: e.target.checked } : item,
                                ),
                              )
                            }
                            className="h-4 w-4 accent-emerald-600"
                          />
                        </label>
                      ))}
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">GST Rate (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={28}
                          value={draftGst}
                          onChange={(e) => setDraftGst(Number(e.target.value))}
                          className="mt-1 w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">Minimum Order Amount (₹)</label>
                        <input
                          type="number"
                          min={0}
                          max={2000}
                          value={draftMinOrder}
                          onChange={(e) => setDraftMinOrder(Number(e.target.value))}
                          className="mt-1 w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Publish Updated Pricing
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* MODULE 4: CUSTOMER DIRECTORY */}
              {module === 'customers' && (
                <div className="rounded-xl border border-slate-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-5">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Customer Directory
                      </h2>
                      <p className="text-xs text-slate-500">
                        Search by name, mobile, customer ID, or order ID.
                      </p>
                    </div>
                    <input
                      type="text"
                      value={custSearch}
                      onChange={(e) => setCustSearch(e.target.value)}
                      placeholder="Search Rahul, +91 98480, CUST-101, FD-2026-001..."
                      className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div className="divide-y divide-slate-100">
                    {filteredCustomers.map((c) => (
                      <div key={c.id} className="p-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="font-display text-base font-bold text-slate-900">
                              {c.name}{' '}
                              <span className="ml-2 font-mono text-xs font-normal text-slate-500">
                                {c.id}
                              </span>
                            </p>
                            <p className="mt-0.5 font-mono text-xs text-slate-600">
                              {c.phone} · {c.email}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                              ₹{c.totalSpent.toFixed(2)} spent
                            </p>
                            <p className="font-mono text-xs text-slate-500">
                              {c.orderCount} orders · {c.orderIds.join(', ') || 'No orders'}
                            </p>
                          </div>
                        </div>
                        {c.addresses.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {c.addresses.map((a) => (
                              <div
                                key={a.id}
                                className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
                              >
                                <strong className="text-slate-900">{a.label}:</strong> {a.street}, {a.area}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MODULE 5: PAYMENTS (SEPARATE LAUNDRY VS TRANSPORT RECORDS) */}
              {module === 'payments' && (
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Separated Payment Ledgers
                      </h2>
                      <p className="text-xs text-slate-500">
                        Laundry payments and Rapido transport payments are strictly separated per
                        accounting policy.
                      </p>
                    </div>
                    <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => setPaymentLedgerTab('laundry')}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          paymentLedgerTab === 'laundry' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                        }`}
                      >
                        FreshDrop Laundry Ledger
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentLedgerTab('transport')}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          paymentLedgerTab === 'transport' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                        }`}
                      >
                        Rapido Transport Ledger
                      </button>
                    </div>
                  </div>

                  {paymentLedgerTab === 'laundry' ? (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5">Payment ID</th>
                            <th className="py-2.5">Order</th>
                            <th className="py-2.5">Method</th>
                            <th className="py-2.5 text-right">Subtotal</th>
                            <th className="py-2.5 text-right">CGST+SGST</th>
                            <th className="py-2.5 text-right">Total</th>
                            <th className="py-2.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {orders.map((o) => (
                            <tr key={o.laundryPayment.id}>
                              <td className="py-3 font-mono font-semibold text-slate-900">{o.laundryPayment.id}</td>
                              <td className="py-3 font-mono">{o.id}</td>
                              <td className="py-3">{o.laundryPayment.method}</td>
                              <td className="py-3 text-right font-mono tabular-nums">₹{o.laundryPayment.subtotal.toFixed(2)}</td>
                              <td className="py-3 text-right font-mono tabular-nums">₹{(o.laundryPayment.cgst + o.laundryPayment.sgst).toFixed(2)}</td>
                              <td className="py-3 text-right font-mono font-semibold tabular-nums">₹{o.laundryPayment.totalAmount.toFixed(2)}</td>
                              <td className="py-3 text-right font-medium text-emerald-700">{o.laundryPayment.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5">Record ID</th>
                            <th className="py-2.5">Order</th>
                            <th className="py-2.5">Provider</th>
                            <th className="py-2.5">Payer</th>
                            <th className="py-2.5 text-right">Estimated / Actual Fare</th>
                            <th className="py-2.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {orders.map((o) => (
                            <tr key={o.transportPayment.id}>
                              <td className="py-3 font-mono font-semibold text-slate-900">{o.transportPayment.id}</td>
                              <td className="py-3 font-mono">{o.id}</td>
                              <td className="py-3">{o.transportPayment.provider}</td>
                              <td className="py-3">{o.transportPayment.payer}</td>
                              <td className="py-3 text-right font-mono tabular-nums">₹{o.transportPayment.amount}</td>
                              <td className="py-3 text-right text-slate-600">{o.transportPayment.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* MODULE 6: REPORTS */}
              {module === 'reports' && (
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Service Mix &amp; GST Tax Summary
                      </h2>
                      <p className="text-xs text-slate-500">
                        Breakdown across active and completed orders at Korlagunta Laundry Hub.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={exportOrdersCsv}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download Orders CSV</span>
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {services.map((svc) => {
                      const svcOrders = orders.filter((o) => o.serviceId === svc.id && o.status !== 'Cancelled');
                      const svcTotal = svcOrders.reduce((s, o) => s + o.totalAmount, 0);
                      return (
                        <div key={svc.id} className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                          <p className="font-display text-sm font-semibold text-slate-900">{svc.name}</p>
                          <p className="mt-2 font-mono text-lg font-bold text-slate-900 tabular-nums">
                            ₹{svcTotal.toFixed(0)}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-500">
                            {svcOrders.length} orders
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MODULE 7: SETTINGS */}
              {module === 'settings' && (
                <form onSubmit={handleSaveSettings} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 max-w-2xl">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Hub &amp; Integration Settings
                  </h2>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Korlagunta Hub Address (Locked 1-way Destination)</label>
                    <input
                      type="text"
                      disabled
                      value={settings.hubAddress}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-600"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Hub Phone</label>
                      <input
                        type="text"
                        value={hubPhone}
                        onChange={(e) => setHubPhone(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Support Email</label>
                      <input
                        type="email"
                        value={hubEmail}
                        onChange={(e) => setHubEmail(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Operating Hours</label>
                    <input
                      type="text"
                      value={operatingHours}
                      onChange={(e) => setOperatingHours(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <label className="flex items-center justify-between rounded-lg border border-slate-200 p-4 text-xs cursor-pointer">
                    <div>
                      <p className="font-semibold text-slate-900">Authorized Rapido Partner API</p>
                      <p className="text-slate-500">Toggle once official Rapido B2B credentials and webhook secret are provisioned.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={rapidoConfigured}
                      onChange={(e) => setRapidoConfigured(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                  </label>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Save Hub Settings
                  </button>
                </form>
              )}

              {/* MODULE 8: STAFF & ACCESS + SUPPORT QUEUE */}
              {module === 'staff' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Staff &amp; Role Access
                    </h2>
                    <div className="mt-4 divide-y divide-slate-100">
                      {staff.map((m) => (
                        <div key={m.id} className="flex items-center justify-between py-3 text-xs">
                          <div>
                            <p className="font-semibold text-slate-900">{m.name}</p>
                            <p className="font-mono text-slate-500">{m.phone}</p>
                          </div>
                          <span className="font-medium text-emerald-700">{m.role}</span>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleAddStaff} className="mt-5 border-t border-slate-200 pt-4 space-y-3">
                      <p className="text-xs font-semibold text-slate-900">Add Hub Staff Member</p>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <input
                          type="text"
                          required
                          placeholder="Name"
                          value={newStaffName}
                          onChange={(e) => setNewStaffName(e.target.value)}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                        <select
                          value={newStaffRole}
                          onChange={(e) =>
                            setNewStaffRole(
                              e.target.value as 'Administrator' | 'Hub Operator' | 'Quality Desk',
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                        >
                          <option value="Hub Operator">Hub Operator</option>
                          <option value="Quality Desk">Quality Desk</option>
                          <option value="Administrator">Administrator</option>
                        </select>
                        <input
                          type="tel"
                          required
                          placeholder="Phone"
                          value={newStaffPhone}
                          onChange={(e) => setNewStaffPhone(e.target.value)}
                          className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                      >
                        Add Staff
                      </button>
                    </form>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Customer Support &amp; Complaints Queue
                    </h2>
                    <div className="mt-4 divide-y divide-slate-100">
                      {tickets.map((t) => (
                        <div key={t.id} className="py-3.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-slate-900">
                              {t.id} · {t.customerName}
                            </span>
                            <select
                              value={t.status}
                              onChange={(e) =>
                                handleTicketStatus(t.id, e.target.value as SupportTicket['status'])
                              }
                              aria-label={`Status for ${t.id}`}
                              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px]"
                            >
                              <option value="Open">Open</option>
                              <option value="In Review">In Review</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                          </div>
                          <p className="mt-1 font-medium text-slate-800">{t.subject}</p>
                          <p className="mt-0.5 text-slate-600">{t.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Detailed Order Record Inspector Drawer / Modal */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Order details ${selectedOrder.id}`}
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50"
        >
          <div className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono text-lg font-bold text-slate-900">
                  {selectedOrder.id} ({selectedOrder.shortCode})
                </p>
                <p className="text-xs text-slate-500">
                  Created {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close order record"
                onClick={() => setSelectedOrderId(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6 text-xs">
              {/* Customer Contact & Address */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-slate-500">Customer Contact</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{selectedOrder.customerName}</p>
                  <p className="font-mono text-slate-700">{selectedOrder.customerPhone}</p>
                  <p className="text-slate-600">{selectedOrder.customerEmail}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-500">Pickup Address &amp; Slot</p>
                  <p className="mt-1 text-slate-800">{selectedOrder.pickupAddress}</p>
                  <p className="mt-1 font-mono text-slate-500">
                    {selectedOrder.pickupDate} · {selectedOrder.pickupSlot}
                  </p>
                </div>
              </div>

              {/* Garment Breakdown & Payment */}
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-display text-sm font-bold text-slate-900">
                    Garments ({selectedOrder.serviceName})
                  </p>
                  <StatusLabel status={selectedOrder.status} />
                </div>
                <div className="mt-3 divide-y divide-slate-100">
                  {selectedOrder.items.map((i) => (
                    <div key={i.garmentId} className="flex justify-between py-2">
                      <span>
                        {i.garmentName} × {i.quantity} (@ ₹{i.unitPrice})
                      </span>
                      <span className="font-mono font-semibold tabular-nums">₹{i.lineTotal.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-3 font-mono">
                  <span>
                    FreshDrop Payment: <strong>{selectedOrder.laundryPayment.status}</strong> (
                    {selectedOrder.laundryPayment.method})
                  </span>
                  <span className="font-bold text-slate-900">
                    Total: ₹{selectedOrder.totalAmount.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Rapido Reference & Captain Info */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-display text-sm font-bold text-slate-900">Rapido Dispatch Info</p>
                  <button
                    type="button"
                    onClick={() => {
                      setDispatchOrderId(selectedOrder.id);
                      setSelectedOrderId(null);
                      setModule('dispatch');
                    }}
                    className="font-medium text-emerald-700 hover:underline cursor-pointer"
                  >
                    Edit in Rapido Dispatch →
                  </button>
                </div>
                <p>
                  Status: <strong>{selectedOrder.dispatch.bookingStatus}</strong> · Ref:{' '}
                  <span className="font-mono">{selectedOrder.dispatch.rapidoRef || 'Not linked'}</span>
                </p>
                <p>
                  Captain:{' '}
                  {selectedOrder.dispatch.captainName
                    ? `${selectedOrder.dispatch.captainName} (${selectedOrder.dispatch.captainVehicle}) · ${selectedOrder.dispatch.captainPhone}`
                    : 'Not assigned'}{' '}
                  · {selectedOrder.dispatch.captainVerified ? 'Verified' : 'Unverified'}
                </p>
              </div>

              {/* Stage Controls */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="font-display text-sm font-bold text-slate-900">Order Stage Controls</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    value={stageSelect}
                    onChange={(e) => setStageSelect(Number(e.target.value) as OrderStage)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value={1}>1. Booking Confirmed</option>
                    <option value={2}>2. Rapido Pickup Requested</option>
                    <option value={3}>3. Captain Assigned</option>
                    <option value={4}>4. Clothes Collected</option>
                    <option value={5}>5. Received at Laundry Shop</option>
                    <option value={6}>6. Processing</option>
                    <option value={7}>7. Ironing Completed</option>
                    <option value={8}>8. Ready for Collection / Store Return</option>
                  </select>
                  <input
                    type="text"
                    value={stageNote}
                    onChange={(e) => setStageNote(e.target.value)}
                    placeholder="Event history note (optional)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdateOrderStage(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save Stage Update</span>
                  </button>
                  {selectedOrder.status !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateOrderStage(true)}
                      className="rounded-lg border border-rose-200 px-4 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>

              {/* Staff Notes */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="font-display text-sm font-bold text-slate-900">Internal Staff Notes</p>
                <form onSubmit={handleAddStaffNote} className="flex gap-2">
                  <input
                    type="text"
                    value={staffNoteInput}
                    onChange={(e) => setStaffNoteInput(e.target.value)}
                    placeholder="Add internal hub note..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    Add Note
                  </button>
                </form>
                {selectedOrder.staffNotes.length > 0 && (
                  <ul className="space-y-1.5 text-slate-700">
                    {selectedOrder.staffNotes.map((n, i) => (
                      <li key={i} className="rounded-md bg-slate-50 px-3 py-2">
                        {n}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Event History */}
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="font-display text-sm font-bold text-slate-900">Order Event History</p>
                <ol className="mt-3 space-y-2.5">
                  {selectedOrder.events.map((ev) => (
                    <li key={ev.id} className="border-b border-slate-100 pb-2 last:border-0">
                      <div className="flex justify-between font-medium text-slate-900">
                        <span>
                          Stage {ev.stage}: {ev.title}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {ev.actor} · {new Date(ev.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-600">{ev.description}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import {
  Download,
  FileText,
  LogOut,
  MapPin,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import type {
  CustomerProfile,
  GarmentId,
  OrderRecord,
  ServiceId,
  StoreSettings,
  SupportTicket,
} from '../types/freshdrop.ts';

interface CustomerAccountPageProps {
  customerToken: string | null;
  onSetCustomerToken: (token: string | null) => void;
  onTrackOrder: (orderId: string) => void;
  onReorder: (serviceId: ServiceId, quantities: Partial<Record<GarmentId, number>>, address: string) => void;
}

type AccountTab = 'orders' | 'payments' | 'pickups' | 'profile' | 'support';

export function CustomerAccountPage({
  customerToken,
  onSetCustomerToken,
  onTrackOrder,
  onReorder,
}: CustomerAccountPageProps) {
  const [phoneInput, setPhoneInput] = useState('+91 98480 12345');
  const [nameInput, setNameInput] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AccountTab>('orders');
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);

  // Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrArea, setAddrArea] = useState('Korlagunta, Tirupati');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrPincode, setAddrPincode] = useState('517501');

  // Support ticket form
  const [ticketOrderId, setTicketOrderId] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');

  // Profile edit
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');

  const loadAccount = useCallback(async (token: string) => {
    setLoadingAccount(true);
    try {
      const res = await fetch('/api/customer/account', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSetCustomerToken(null);
        return;
      }
      const data = await res.json();
      setCustomer(data.customer);
      setEditName(data.customer.name);
      setEditEmail(data.customer.email);
      setOrders(data.orders);
      setTickets(data.tickets);
      setSettings(data.settings);
    } finally {
      setLoadingAccount(false);
    }
  }, [onSetCustomerToken]);

  useEffect(() => {
    if (customerToken) {
      loadAccount(customerToken);
    }
  }, [customerToken, loadAccount]);

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/customer/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate OTP.');
      setOtpRequested(true);
      setPreviewOtp(data.previewOtp);
      setOtpCode(data.previewOtp);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'OTP request failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/customer/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneInput, code: otpCode, name: nameInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed.');
      onSetCustomerToken(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid OTP.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = async (customerId: string) => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/customer/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign-in failed.');
      onSetCustomerToken(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!customerToken) return;
    setActionMsg(null);
    const res = await fetch(`/api/customer/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ reason: 'Customer requested cancellation from My Orders.' }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.error || 'Unable to cancel order.');
      return;
    }
    setActionMsg(`Order ${orderId} cancelled. Any online laundry payment has been marked for refund.`);
    loadAccount(customerToken);
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    const res = await fetch('/api/customer/addresses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        label: addrLabel,
        street: addrStreet,
        area: addrArea,
        landmark: addrLandmark,
        pincode: addrPincode,
      }),
    });
    if (res.ok) {
      setAddrStreet('');
      setAddrLandmark('');
      setActionMsg('Saved new Tirupati pickup address.');
      loadAccount(customerToken);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    const res = await fetch('/api/customer/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ name: editName, email: editEmail }),
    });
    if (res.ok) {
      setActionMsg('Customer profile updated.');
      loadAccount(customerToken);
    }
  };

  const handleSubmitTicket = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    const res = await fetch('/api/customer/tickets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        orderId: ticketOrderId || undefined,
        subject: ticketSubject,
        message: ticketMessage,
      }),
    });
    if (res.ok) {
      setTicketSubject('');
      setTicketMessage('');
      setActionMsg('Support ticket submitted to Korlagunta Hub desk.');
      loadAccount(customerToken);
    }
  };

  const downloadInvoiceText = (order: OrderRecord) => {
    const lines = [
      'FRESHDROP LAUNDRY — TAX INVOICE',
      `Invoice No: ${order.invoiceNumber}`,
      `Order ID: ${order.id}`,
      `GSTIN: ${settings?.gstin ?? '37AABCF4821D1Z5'} | SAC: ${settings?.sacCode ?? '999712'}`,
      `Hub: ${settings?.hubAddress ?? 'Korlagunta, Tirupati'}`,
      '--------------------------------------------------',
      `Customer: ${order.customerName} (${order.customerPhone})`,
      `Pickup Address: ${order.pickupAddress}`,
      `Service: ${order.serviceName}`,
      '--------------------------------------------------',
      ...order.items.map(
        (i) => `${i.garmentName} x ${i.quantity} @ Rs.${i.unitPrice} = Rs.${i.lineTotal.toFixed(2)}`,
      ),
      '--------------------------------------------------',
      `Laundry Subtotal: Rs.${order.subtotal.toFixed(2)}`,
      `CGST (9%): Rs.${order.cgst.toFixed(2)}`,
      `SGST (9%): Rs.${order.sgst.toFixed(2)}`,
      `Grand Total: Rs.${order.totalAmount.toFixed(2)}`,
      `Laundry Payment Status: ${order.laundryPayment.status} (${order.laundryPayment.method})`,
      `Rapido Pickup Transport: Paid directly to Rapido (${order.transportPayment.payer})`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${order.invoiceNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!customerToken) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-12">
        <div className="mx-auto max-w-md px-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <p className="text-xs font-medium text-emerald-700">Customer Account</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Sign in to My Orders
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Verify your mobile number via OTP to view active orders, GST invoices, saved addresses,
              and payment history.
            </p>

            {authError && (
              <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                {authError}
              </div>
            )}

            {!otpRequested ? (
              <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="otp-phone" className="block text-sm font-medium text-slate-900">
                    Mobile Number
                  </label>
                  <input
                    id="otp-phone"
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="otp-name" className="block text-sm font-medium text-slate-900">
                    Name (for new accounts)
                  </label>
                  <input
                    id="otp-name"
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Optional if existing customer"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  {authLoading ? 'Sending OTP...' : 'Send Verification OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
                {previewOtp && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    Preview SMS OTP for <span className="font-mono">{phoneInput}</span>:{' '}
                    <strong className="font-mono">{previewOtp}</strong>
                  </div>
                )}
                <div>
                  <label htmlFor="otp-code" className="block text-sm font-medium text-slate-900">
                    Enter 4-Digit OTP
                  </label>
                  <input
                    id="otp-code"
                    type="text"
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm tracking-widest focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOtpRequested(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    {authLoading ? 'Verifying...' : 'Verify & Sign In'}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6 border-t border-slate-200 pt-5">
              <p className="text-xs font-medium text-slate-500">Quick Sample Account Preview</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDemoLogin('CUST-101')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-emerald-600 cursor-pointer"
                >
                  <span className="block font-semibold text-slate-900">Rahul Sharma</span>
                  <span className="font-mono text-[11px] text-slate-500">2 orders</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('CUST-102')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-emerald-600 cursor-pointer"
                >
                  <span className="block font-semibold text-slate-900">Priya Reddy</span>
                  <span className="font-mono text-[11px] text-slate-500">1 active order</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeOrders = orders.filter((o) => o.status !== 'Completed' && o.status !== 'Cancelled');
  const pastOrders = orders.filter((o) => o.status === 'Completed' || o.status === 'Cancelled');

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Account Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <p className="text-xs font-medium text-emerald-700">Customer Portal</p>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-slate-900">
              {customer?.name || 'Customer Account'}
            </h1>
            <p className="mt-1 font-mono text-xs text-slate-500">
              {customer?.phone} · {customer?.email} · {customer?.id}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSetCustomerToken(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
          {(
            [
              { id: 'orders', label: `Orders (${orders.length})` },
              { id: 'payments', label: 'Payment History' },
              { id: 'pickups', label: 'Pickup History' },
              { id: 'profile', label: 'Profile & Addresses' },
              { id: 'support', label: `Support (${tickets.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {actionMsg && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
            {actionMsg}
          </div>
        )}

        {loadingAccount ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Loading account details...
          </div>
        ) : (
          <div className="mt-6">
            {tab === 'orders' && (
              <div className="space-y-8">
                {/* Active Orders */}
                <section>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Active Orders ({activeOrders.length})
                  </h2>
                  {activeOrders.length === 0 ? (
                    <p className="mt-3 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                      No active orders right now.
                    </p>
                  ) : (
                    <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                      {activeOrders.map((order) => (
                        <div key={order.id} className="rounded-xl border border-slate-200 bg-white p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-mono text-base font-bold text-slate-900">{order.id}</p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {order.serviceName} · Stage {order.currentStage} of 8
                              </p>
                            </div>
                            <StatusLabel status={order.status} />
                          </div>

                          <div className="mt-4 space-y-1 text-xs text-slate-600">
                            <p>
                              Items:{' '}
                              {order.items.map((i) => `${i.garmentName} (${i.quantity})`).join(', ')}
                            </p>
                            <p className="font-mono font-semibold text-slate-900 tabular-nums">
                              Laundry Bill: ₹{order.totalAmount.toFixed(2)} ({order.laundryPayment.status})
                            </p>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                            <button
                              type="button"
                              onClick={() => onTrackOrder(order.id)}
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              Live Track
                            </button>
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(order)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>GST Invoice</span>
                            </button>
                            {order.currentStage < 4 && (
                              <button
                                type="button"
                                onClick={() => handleCancelOrder(order.id)}
                                className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                              >
                                Request Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Past Orders */}
                <section>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Past Orders ({pastOrders.length})
                  </h2>
                  <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="px-5 py-3">Order ID</th>
                          <th className="px-5 py-3">Service</th>
                          <th className="px-5 py-3">Date</th>
                          <th className="px-5 py-3 text-right">Amount</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pastOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 font-mono font-semibold text-slate-900">{order.id}</td>
                            <td className="px-5 py-3.5 text-slate-700">{order.serviceName}</td>
                            <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{order.pickupDate}</td>
                            <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-900">
                              ₹{order.totalAmount.toFixed(2)}
                            </td>
                            <td className="px-5 py-3.5">
                              <StatusLabel status={order.status} />
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setInvoiceOrder(order)}
                                  className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  Invoice
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const qMap: Partial<Record<GarmentId, number>> = {};
                                    order.items.forEach((i) => {
                                      qMap[i.garmentId] = i.quantity;
                                    });
                                    onReorder(order.serviceId, qMap, order.pickupAddress);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                  <span>Reorder</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {tab === 'payments' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    FreshDrop Laundry Payments
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Garment care charges including CGST &amp; SGST
                  </p>
                  <div className="mt-4 divide-y divide-slate-100">
                    {orders.map((o) => (
                      <div key={o.laundryPayment.id} className="flex items-center justify-between py-3 text-sm">
                        <div>
                          <p className="font-mono font-semibold text-slate-900">{o.id}</p>
                          <p className="text-xs text-slate-500">
                            {o.laundryPayment.method} · Ref {o.laundryPayment.transactionRef}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold text-slate-900 tabular-nums">
                            ₹{o.laundryPayment.totalAmount.toFixed(2)}
                          </p>
                          <p className="text-xs text-emerald-700">{o.laundryPayment.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Rapido Transport Records (Separate)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Rapido pickup fares settled directly with Rapido Captains
                  </p>
                  <div className="mt-4 divide-y divide-slate-100">
                    {orders.map((o) => (
                      <div key={o.transportPayment.id} className="flex items-center justify-between py-3 text-sm">
                        <div>
                          <p className="font-mono font-semibold text-slate-900">{o.id}</p>
                          <p className="text-xs text-slate-500">
                            {o.transportPayment.provider} · {o.transportPayment.payer}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold text-slate-900 tabular-nums">
                            ₹{o.transportPayment.amount}
                          </p>
                          <p className="text-xs text-slate-500">{o.transportPayment.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'pickups' && (
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Rapido Pickup History
                </h2>
                <div className="mt-4 divide-y divide-slate-100">
                  {orders.map((o) => (
                    <div key={o.dispatch.id} className="flex flex-wrap items-center justify-between gap-4 py-4 text-sm">
                      <div className="flex items-start gap-3">
                        <Truck className="mt-0.5 h-4 w-4 text-emerald-600" aria-hidden="true" />
                        <div>
                          <p className="font-mono font-semibold text-slate-900">
                            {o.id} · {o.dispatch.bookingStatus}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">{o.dispatch.pickupAddress}</p>
                          {o.dispatch.captainVerified && o.dispatch.captainName && (
                            <p className="mt-1 font-mono text-xs text-slate-500">
                              Captain: {o.dispatch.captainName} ({o.dispatch.captainVehicle})
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-xs text-slate-500">
                        {o.dispatch.rapidoRef || 'No Ref Linked'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'profile' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleSaveProfile}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-5"
                >
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <h2 className="font-display text-base font-bold text-slate-900">Personal Profile</h2>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Full Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Email</label>
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Save Profile
                  </button>
                </form>

                <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <h2 className="font-display text-base font-bold text-slate-900">Saved Tirupati Addresses</h2>
                  </div>

                  <div className="mt-4 space-y-3">
                    {customer?.addresses.map((addr) => (
                      <div key={addr.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">{addr.label}</span>
                          {addr.isDefault && (
                            <span className="font-mono text-[11px] text-emerald-700">Default</span>
                          )}
                        </div>
                        <p className="mt-1 text-slate-700">
                          {addr.street}, {addr.area} — {addr.pincode}
                        </p>
                        {addr.landmark && <p className="mt-0.5 text-slate-500">Landmark: {addr.landmark}</p>}
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddAddress} className="mt-5 border-t border-slate-200 pt-5 space-y-3">
                    <p className="text-xs font-semibold text-slate-900">Add New Address</p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Label (Home / Office)"
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Area (e.g. Korlagunta, Tirupati)"
                        value={addrArea}
                        onChange={(e) => setAddrArea(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Flat / Street Address"
                        value={addrStreet}
                        onChange={(e) => setAddrStreet(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2 focus:border-emerald-600 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Landmark"
                        value={addrLandmark}
                        onChange={(e) => setAddrLandmark(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Pincode"
                        value={addrPincode}
                        onChange={(e) => setAddrPincode(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Address</span>
                    </button>
                  </form>
                </div>
              </div>
            )}

            {tab === 'support' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleSubmitTicket}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-5"
                >
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Raise Support Request or Complaint
                  </h2>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Related Order (Optional)</label>
                    <select
                      value={ticketOrderId}
                      onChange={(e) => setTicketOrderId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="">General Account Inquiry</option>
                      {orders.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.id} — {o.serviceName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Subject</label>
                    <input
                      type="text"
                      required
                      value={ticketSubject}
                      onChange={(e) => setTicketSubject(e.target.value)}
                      placeholder="e.g., Garment care question or pickup delay"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Description</label>
                    <textarea
                      rows={3}
                      required
                      value={ticketMessage}
                      onChange={(e) => setTicketMessage(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Submit Ticket
                  </button>
                </form>

                <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
                  <h2 className="font-display text-base font-bold text-slate-900">Your Support Tickets</h2>
                  {tickets.length === 0 ? (
                    <p className="mt-4 text-sm text-slate-500">No support requests logged.</p>
                  ) : (
                    <div className="mt-4 divide-y divide-slate-100">
                      {tickets.map((t) => (
                        <div key={t.id} className="py-3.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono font-semibold text-slate-900">
                              {t.id} {t.orderId ? `· ${t.orderId}` : ''}
                            </span>
                            <span className="font-medium text-emerald-700">{t.status}</span>
                          </div>
                          <p className="mt-1 text-sm font-medium text-slate-800">{t.subject}</p>
                          <p className="mt-1 text-xs text-slate-600">{t.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* GST Invoice Modal */}
      {invoiceOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Tax Invoice ${invoiceOrder.invoiceNumber}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="font-display text-lg font-bold text-slate-900">FreshDrop Laundry</p>
                <p className="text-xs text-slate-500">Tax Invoice · {invoiceOrder.invoiceNumber}</p>
              </div>
              <button
                type="button"
                aria-label="Close invoice"
                onClick={() => setInvoiceOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer no-print"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-slate-500">Billed To</p>
                <p className="mt-0.5 font-semibold text-slate-900">{invoiceOrder.customerName}</p>
                <p className="font-mono text-slate-600">{invoiceOrder.customerPhone}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-500">Supplier GSTIN / SAC</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900">
                  {settings?.gstin ?? '37AABCF4821D1Z5'}
                </p>
                <p className="font-mono text-slate-600">SAC: {settings?.sacCode ?? '999712'}</p>
              </div>
            </div>

            <table className="mt-5 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="py-2 pl-2">Garment ({invoiceOrder.serviceName})</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 pr-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoiceOrder.items.map((item) => (
                  <tr key={item.garmentId}>
                    <td className="py-2.5 pl-2 text-slate-800">{item.garmentName}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{item.quantity}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">₹{item.unitPrice}</td>
                    <td className="py-2.5 pr-2 text-right font-mono font-medium tabular-nums">
                      ₹{item.lineTotal.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Subtotal</span>
                <span className="font-mono tabular-nums">₹{invoiceOrder.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>CGST (9%)</span>
                <span className="font-mono tabular-nums">₹{invoiceOrder.cgst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>SGST (9%)</span>
                <span className="font-mono tabular-nums">₹{invoiceOrder.sgst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Total Paid ({invoiceOrder.laundryPayment.method})</span>
                <span className="font-mono tabular-nums">₹{invoiceOrder.totalAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                Note: Rapido doorstep pickup charges belong to Rapido and are recorded separately from
                FreshDrop GST invoices.
              </span>
            </div>

            <div className="mt-6 flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => downloadInvoiceText(invoiceOrder)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

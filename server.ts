import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GARMENTS, STAGE_METADATA, store } from './server/store.ts';
import type { GarmentId, OrderStage, ServiceId } from './src/types/freshdrop.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthedRequest extends Request {
  auth?: { role: 'admin' | 'customer'; sub: string; name: string };
}

function parseBearer(req: Request): { role: 'admin' | 'customer'; sub: string; name: string } | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  return store.verifyToken(token);
}

function requireCustomer(req: AuthedRequest, res: Response, next: NextFunction): void {
  const auth = parseBearer(req);
  if (!auth || auth.role !== 'customer') {
    res.status(401).json({ error: 'Please sign in to access your customer account.' });
    return;
  }
  req.auth = auth;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const auth = parseBearer(req);
  if (!auth || auth.role !== 'admin') {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  req.auth = auth;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public Catalog & Settings
  app.get('/api/catalog', (_req, res) => {
    res.json({
      services: store.services,
      garments: GARMENTS,
      pricingMatrix: store.pricingMatrix,
      settings: store.settings,
      stages: STAGE_METADATA,
    });
  });

  // Public Order Tracking (Business Rule #6 & #9 enforced inside store)
  app.get('/api/orders/track/:orderId', (req, res) => {
    const order = store.getPublicTrackingOrder(String(req.params.orderId || ''));
    if (!order) {
      res.status(404).json({ error: 'Order ID not found. Try FD-2026-001, FD-2026-002, or FD-2026-003.' });
      return;
    }
    res.json({ order, hubAddress: store.settings.hubAddress });
  });

  // Create Booking (Business Rules #1, #2, #3, #5, #8, #10)
  app.post('/api/orders', (req, res) => {
    try {
      const body = req.body ?? {};
      const idempotencyKey = String(req.headers['idempotency-key'] || body.idempotencyKey || '').trim();
      if (!idempotencyKey) {
        res.status(400).json({ error: 'Idempotency key is required to prevent duplicate bookings.' });
        return;
      }

      const customerName = String(body.customerName || '').trim();
      const customerPhone = String(body.customerPhone || '').trim();
      const customerEmail = String(body.customerEmail || '').trim();
      const pickupAddress = String(body.pickupAddress || '').trim();
      const pickupLandmark = String(body.pickupLandmark || '').trim();
      const pickupDate = String(body.pickupDate || '').trim();
      const pickupSlot = String(body.pickupSlot || '').trim();
      const serviceId = body.serviceId as ServiceId;
      const returnPreference =
        body.returnPreference === 'Store Return Desk' ? 'Store Return Desk' : 'Customer Hub Collection';
      const paymentMethod = (['UPI', 'Card', 'Netbanking', 'Pay at Hub'].includes(body.paymentMethod)
        ? body.paymentMethod
        : 'UPI') as 'UPI' | 'Card' | 'Netbanking' | 'Pay at Hub';

      if (!customerName || customerPhone.replace(/\D/g, '').length < 10) {
        res.status(400).json({ error: 'Please provide a valid customer name and 10-digit mobile number.' });
        return;
      }
      if (!pickupAddress || pickupAddress.length < 8) {
        res.status(400).json({ error: 'Please enter a complete Tirupati pickup street address.' });
        return;
      }
      if (!pickupDate || !pickupSlot) {
        res.status(400).json({ error: 'Please select a pickup date and time window.' });
        return;
      }

      const quantities: Partial<Record<GarmentId, number>> = {};
      for (const g of GARMENTS) {
        const rawQty = Number(body.quantities?.[g.id] ?? 0);
        if (Number.isFinite(rawQty) && rawQty > 0) {
          quantities[g.id] = Math.min(100, Math.floor(rawQty));
        }
      }

      const carePreferences = {
        starch: (['None', 'Light', 'Medium'].includes(body.carePreferences?.starch)
          ? body.carePreferences.starch
          : 'None') as 'None' | 'Light' | 'Medium',
        packaging: (body.carePreferences?.packaging === 'Hanger' ? 'Hanger' : 'Folded') as 'Folded' | 'Hanger',
        stainNotes: String(body.carePreferences?.stainNotes || '').slice(0, 300),
      };

      const order = store.createOrder({
        idempotencyKey,
        serviceId,
        quantities,
        carePreferences,
        pickupAddress,
        pickupLandmark,
        pickupDate,
        pickupSlot,
        returnPreference,
        customerName,
        customerPhone,
        customerEmail,
        paymentMethod,
      });

      const customerToken = store.signToken({
        role: 'customer',
        sub: order.customerId,
        name: order.customerName,
      });

      res.status(201).json({ order, customerToken });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create booking.' });
    }
  });

  // Record Customer Rapido Handoff (Business Rules #1, #2, #3)
  app.post('/api/orders/:orderId/rapido-handoff', (req, res) => {
    const order = store.orders.find(
      (o) => o.id.toUpperCase() === String(req.params.orderId).toUpperCase(),
    );
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (order.status === 'Cancelled') {
      res.status(400).json({ error: 'Cannot initiate pickup for a cancelled order.' });
      return;
    }

    // Business rule #1: At most one Rapido pickup dispatch per order
    const rapidoRefInput = String(req.body?.rapidoRef || '').trim();
    if (order.dispatch.bookingStatus !== 'Not Requested' && !rapidoRefInput) {
      res.json({ order: store.getPublicTrackingOrder(order.id), message: 'Rapido pickup already requested for this order.' });
      return;
    }

    if (rapidoRefInput) {
      order.dispatch.rapidoRef = rapidoRefInput.slice(0, 40);
    }

    if (order.dispatch.bookingStatus === 'Not Requested') {
      order.dispatch.bookingStatus = 'External Redirect Initiated';
      order.dispatch.updatedAt = new Date().toISOString();
      if (order.currentStage < 2) {
        order.currentStage = 2;
        order.status = 'Pickup';
        store.appendEvent(
          order,
          2,
          'Rapido Pickup Requested',
          `Customer initiated external Rapido pickup to ${store.settings.hubName}.`,
          'Customer',
        );
      }
    } else if (rapidoRefInput) {
      order.dispatch.updatedAt = new Date().toISOString();
      store.appendEvent(
        order,
        order.currentStage,
        'Rapido Reference Recorded',
        `Customer attached Rapido reference ${order.dispatch.rapidoRef}.`,
        'Customer',
      );
    }

    res.json({ order: store.getPublicTrackingOrder(order.id) });
  });

  // Contact / General Inquiry
  app.post('/api/contact', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const subject = String(req.body?.subject || 'General Inquiry').trim();
    const message = String(req.body?.message || '').trim();
    if (!name || phone.replace(/\D/g, '').length < 10 || !message) {
      res.status(400).json({ error: 'Please fill in your name, 10-digit mobile number, and message.' });
      return;
    }
    const customer = store.getOrCreateCustomer(phone, name);
    const ticket = {
      id: `TKT-2026-${10 + store.tickets.length + 1}`,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      subject: subject.slice(0, 120),
      message: message.slice(0, 600),
      status: 'Open' as const,
      createdAt: new Date().toISOString(),
    };
    store.tickets.unshift(ticket);
    res.status(201).json({ ticket });
  });

  // Customer OTP Auth
  app.post('/api/customer/auth/request-otp', (req, res) => {
    const phone = String(req.body?.phone || '').trim();
    if (phone.replace(/\D/g, '').length < 10) {
      res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });
      return;
    }
    const previewOtp = store.requestCustomerOtp(phone);
    res.json({
      message: 'Verification code generated for preview.',
      previewOtp,
    });
  });

  app.post('/api/customer/auth/verify-otp', (req, res) => {
    const phone = String(req.body?.phone || '').trim();
    const code = String(req.body?.code || '').trim();
    const name = String(req.body?.name || '').trim();
    const customer = store.verifyCustomerOtp(phone, code, name);
    if (!customer) {
      res.status(401).json({ error: 'Invalid or expired OTP code. Please request a new code.' });
      return;
    }
    const token = store.signToken({ role: 'customer', sub: customer.id, name: customer.name });
    res.json({ token, customer });
  });

  // Quick demo customer sign-in for preview convenience (Rahul Sharma / Priya Reddy)
  app.post('/api/customer/auth/demo', (req, res) => {
    const customerId = String(req.body?.customerId || 'CUST-101');
    const customer = store.customers.find((c) => c.id === customerId) ?? store.customers[0];
    const token = store.signToken({ role: 'customer', sub: customer.id, name: customer.name });
    res.json({ token, customer });
  });

  // Authenticated Customer Account Data
  app.get('/api/customer/account', requireCustomer, (req: AuthedRequest, res) => {
    const customer = store.customers.find((c) => c.id === req.auth!.sub);
    if (!customer) {
      res.status(404).json({ error: 'Customer profile not found.' });
      return;
    }
    const orders = store.orders
      .filter((o) => o.customerId === customer.id)
      .map((o) => ({
        ...o,
        dispatch: {
          ...o.dispatch,
          captainName: o.dispatch.captainVerified ? o.dispatch.captainName : null,
          captainVehicle: o.dispatch.captainVerified ? o.dispatch.captainVehicle : null,
          captainPhone: o.dispatch.captainVerified ? o.dispatch.captainPhone : null,
        },
      }));
    const tickets = store.tickets.filter((t) => t.customerId === customer.id);
    res.json({ customer, orders, tickets, settings: store.settings });
  });

  app.patch('/api/customer/profile', requireCustomer, (req: AuthedRequest, res) => {
    const customer = store.customers.find((c) => c.id === req.auth!.sub);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim();
    if (name) customer.name = name.slice(0, 80);
    if (email) customer.email = email.slice(0, 120);
    res.json({ customer });
  });

  app.post('/api/customer/addresses', requireCustomer, (req: AuthedRequest, res) => {
    const customer = store.customers.find((c) => c.id === req.auth!.sub);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const label = String(req.body?.label || 'Home').trim();
    const street = String(req.body?.street || '').trim();
    const area = String(req.body?.area || 'Korlagunta, Tirupati').trim();
    const landmark = String(req.body?.landmark || '').trim();
    const pincode = String(req.body?.pincode || '517501').trim();
    if (!street) {
      res.status(400).json({ error: 'Street address is required.' });
      return;
    }
    const isDefault = Boolean(req.body?.isDefault) || customer.addresses.length === 0;
    if (isDefault) {
      customer.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    const addr = {
      id: `ADDR-${Date.now()}`,
      label: label.slice(0, 30),
      street: street.slice(0, 180),
      area: area.slice(0, 80),
      landmark: landmark.slice(0, 100),
      pincode: pincode.slice(0, 10),
      isDefault,
    };
    customer.addresses.push(addr);
    res.status(201).json({ addresses: customer.addresses });
  });

  app.post('/api/customer/orders/:orderId/cancel', requireCustomer, (req: AuthedRequest, res) => {
    const order = store.orders.find(
      (o) => o.id === req.params.orderId && o.customerId === req.auth!.sub,
    );
    if (!order) {
      res.status(404).json({ error: 'Order not found for your account.' });
      return;
    }
    if (order.status === 'Cancelled') {
      res.status(400).json({ error: 'Order is already cancelled.' });
      return;
    }
    // Cancellation subject to order status (cannot cancel after Clothes Collected stage 4)
    if (order.currentStage >= 4) {
      res.status(400).json({
        error: 'Clothes have already been collected. Please raise a support request for assistance.',
      });
      return;
    }
    order.status = 'Cancelled';
    order.dispatch.bookingStatus = 'Cancelled';
    if (order.laundryPayment.status === 'Paid') {
      order.laundryPayment.status = 'Refunded';
    }
    store.appendEvent(
      order,
      order.currentStage,
      'Order Cancelled',
      String(req.body?.reason || 'Cancelled by customer prior to garment pickup.'),
      'Customer',
    );
    res.json({ order });
  });

  app.post('/api/customer/tickets', requireCustomer, (req: AuthedRequest, res) => {
    const customer = store.customers.find((c) => c.id === req.auth!.sub);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const subject = String(req.body?.subject || '').trim();
    const message = String(req.body?.message || '').trim();
    const orderId = req.body?.orderId ? String(req.body.orderId).trim() : undefined;
    if (!subject || !message) {
      res.status(400).json({ error: 'Subject and description are required.' });
      return;
    }
    const ticket = {
      id: `TKT-2026-${10 + store.tickets.length + 1}`,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      orderId,
      subject: subject.slice(0, 120),
      message: message.slice(0, 600),
      status: 'Open' as const,
      createdAt: new Date().toISOString(),
    };
    store.tickets.unshift(ticket);
    res.status(201).json({ ticket });
  });

  // Admin Auth Routes (SecureCoder first-run claim or env passcode)
  app.get('/api/admin/auth/status', (_req, res) => {
    res.json({
      configured: store.isAdminConfigured(),
      envManaged: store.hasEnvAdminPasscode(),
    });
  });

  app.post('/api/admin/auth/claim', (req, res) => {
    const passcode = String(req.body?.passcode || '').trim();
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Administrator passcode must be at least 6 characters.' });
      return;
    }
    const claimed = store.claimAdminPasscode(passcode);
    if (!claimed) {
      res.status(409).json({ error: 'Administrator passcode is already configured. Please sign in.' });
      return;
    }
    const token = store.signToken({ role: 'admin', sub: 'ADMIN-01', name: 'FreshDrop Administrator' });
    res.status(201).json({ token });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    if (!store.isAdminConfigured()) {
      res.status(409).json({ error: 'Administrator passcode is not yet claimed.' });
      return;
    }
    const passcode = String(req.body?.passcode || '').trim();
    if (!store.verifyAdminPasscode(passcode)) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }
    const token = store.signToken({ role: 'admin', sub: 'ADMIN-01', name: 'FreshDrop Administrator' });
    res.json({ token });
  });

  // Protected Admin Operations Routes
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json(store.getAdminOverview());
  });

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    res.json({ orders: store.orders });
  });

  app.patch('/api/admin/orders/:orderId/stage', requireAdmin, (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const stageNum = Number(req.body?.stage) as OrderStage;
    const cancel = Boolean(req.body?.cancel);

    if (cancel) {
      order.status = 'Cancelled';
      order.dispatch.bookingStatus = 'Cancelled';
      if (order.laundryPayment.status === 'Paid') {
        order.laundryPayment.status = 'Refunded';
      }
      store.appendEvent(
        order,
        order.currentStage,
        'Order Cancelled by Administrator',
        String(req.body?.note || 'Cancelled from operations console.'),
        'Administrator',
      );
      res.json({ order });
      return;
    }

    if (![1, 2, 3, 4, 5, 6, 7, 8].includes(stageNum)) {
      res.status(400).json({ error: 'Invalid order stage (must be 1 to 8).' });
      return;
    }

    order.currentStage = stageNum;
    order.status = store.mapStageToStatus(stageNum);
    if (stageNum >= 4 && order.dispatch.bookingStatus !== 'Arrived at Hub') {
      order.dispatch.bookingStatus = stageNum >= 5 ? 'Arrived at Hub' : 'Collected';
      order.dispatch.updatedAt = new Date().toISOString();
    }
    if (stageNum === 8 && order.laundryPayment.status === 'Pending') {
      order.laundryPayment.status = 'Paid';
    }

    const meta = STAGE_METADATA[stageNum];
    // Business rule #7: Admin status changes must be recorded in the order event history
    store.appendEvent(
      order,
      stageNum,
      meta.title,
      String(req.body?.note || meta.defaultDesc),
      'Administrator',
    );
    res.json({ order });
  });

  app.post('/api/admin/orders/:orderId/notes', requireAdmin, (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const note = String(req.body?.note || '').trim();
    if (!note) {
      res.status(400).json({ error: 'Note cannot be empty.' });
      return;
    }
    order.staffNotes.unshift(`${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} — ${note.slice(0, 300)}`);
    order.updatedAt = new Date().toISOString();
    res.json({ order });
  });

  app.patch('/api/admin/orders/:orderId/dispatch', requireAdmin, (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const b = req.body ?? {};
    if (typeof b.rapidoRef === 'string') order.dispatch.rapidoRef = b.rapidoRef.trim() || null;
    if (typeof b.captainName === 'string') order.dispatch.captainName = b.captainName.trim() || null;
    if (typeof b.captainVehicle === 'string') order.dispatch.captainVehicle = b.captainVehicle.trim() || null;
    if (typeof b.captainPhone === 'string') order.dispatch.captainPhone = b.captainPhone.trim() || null;
    if (typeof b.captainVerified === 'boolean') order.dispatch.captainVerified = b.captainVerified;
    if (typeof b.trackingUrl === 'string') {
      const cleanUrl = b.trackingUrl.trim();
      if (!cleanUrl) {
        order.dispatch.trackingUrl = null;
      } else {
        try {
          const parsed = new URL(cleanUrl);
          if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            order.dispatch.trackingUrl = cleanUrl;
          }
        } catch {
          res.status(400).json({ error: 'Tracking URL must be a valid https:// or http:// link.' });
          return;
        }
      }
    }
    if (
      ['Not Requested', 'External Redirect Initiated', 'Captain Assigned', 'Collected', 'Arrived at Hub', 'Cancelled'].includes(
        b.bookingStatus,
      )
    ) {
      order.dispatch.bookingStatus = b.bookingStatus;
    }
    if (typeof b.estimatedRapidoFare === 'number' && Number.isFinite(b.estimatedRapidoFare)) {
      order.dispatch.estimatedRapidoFare = Math.max(0, Math.round(b.estimatedRapidoFare));
      order.transportPayment.amount = order.dispatch.estimatedRapidoFare;
    }
    if (b.payer === 'FreshDrop Subsidized' || b.payer === 'Customer Direct') {
      order.transportPayment.payer = b.payer;
      order.dispatch.paidDirectlyByCustomer = b.payer === 'Customer Direct';
      order.transportPayment.status = b.payer === 'Customer Direct' ? 'Customer Settled' : 'Hub Recorded';
    }

    order.dispatch.updatedAt = new Date().toISOString();

    if (order.dispatch.captainVerified && order.dispatch.captainName && order.currentStage < 3) {
      order.currentStage = 3;
      order.status = 'Pickup';
      order.dispatch.bookingStatus = 'Captain Assigned';
    }

    store.appendEvent(
      order,
      order.currentStage,
      'Rapido Dispatch Updated',
      `Dispatch status: ${order.dispatch.bookingStatus}${order.dispatch.rapidoRef ? ` · Ref ${order.dispatch.rapidoRef}` : ''}${order.dispatch.captainVerified ? ' · Captain Verified' : ' · Captain Unverified'}`,
      'Administrator',
    );

    res.json({ order });
  });

  app.put('/api/admin/pricing', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    if (body.pricingMatrix) {
      for (const g of GARMENTS) {
        for (const s of store.services) {
          const nextPrice = Number(body.pricingMatrix?.[g.id]?.[s.id]);
          if (Number.isFinite(nextPrice) && nextPrice >= 5 && nextPrice <= 5000) {
            store.pricingMatrix[g.id][s.id] = Math.round(nextPrice);
          }
        }
      }
    }
    if (Array.isArray(body.services)) {
      for (const item of body.services) {
        const target = store.services.find((s) => s.id === item.id);
        if (target && typeof item.active === 'boolean') {
          target.active = item.active;
        }
      }
    }
    if (typeof body.gstRate === 'number' && body.gstRate >= 0 && body.gstRate <= 28) {
      store.settings.gstRate = Number(body.gstRate.toFixed(2));
    }
    if (typeof body.minOrderAmount === 'number' && body.minOrderAmount >= 0 && body.minOrderAmount <= 2000) {
      store.settings.minOrderAmount = Math.round(body.minOrderAmount);
    }
    store.recomputeServiceStartingPrices();
    res.json({
      services: store.services,
      pricingMatrix: store.pricingMatrix,
      settings: store.settings,
    });
  });

  app.get('/api/admin/customers', requireAdmin, (_req, res) => {
    const directory = store.customers.map((customer) => {
      const custOrders = store.orders.filter((o) => o.customerId === customer.id);
      const totalSpent = custOrders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + o.totalAmount, 0);
      return {
        ...customer,
        orderCount: custOrders.length,
        totalSpent: Number(totalSpent.toFixed(2)),
        lastOrderId: custOrders[0]?.id ?? null,
        orderIds: custOrders.map((o) => o.id),
      };
    });
    res.json({ customers: directory });
  });

  app.get('/api/admin/tickets', requireAdmin, (_req, res) => {
    res.json({ tickets: store.tickets });
  });

  app.patch('/api/admin/tickets/:ticketId', requireAdmin, (req, res) => {
    const ticket = store.tickets.find((t) => t.id === req.params.ticketId);
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    if (['Open', 'In Review', 'Resolved'].includes(req.body?.status)) {
      ticket.status = req.body.status;
    }
    res.json({ ticket });
  });

  app.patch('/api/admin/settings', requireAdmin, (req, res) => {
    const b = req.body ?? {};
    if (typeof b.operatingHours === 'string' && b.operatingHours.trim()) {
      store.settings.operatingHours = b.operatingHours.trim().slice(0, 80);
    }
    if (typeof b.hubPhone === 'string' && b.hubPhone.trim()) {
      store.settings.hubPhone = b.hubPhone.trim().slice(0, 30);
    }
    if (typeof b.hubEmail === 'string' && b.hubEmail.trim()) {
      store.settings.hubEmail = b.hubEmail.trim().slice(0, 80);
    }
    if (typeof b.rapidoProviderConfigured === 'boolean') {
      store.settings.rapidoProviderConfigured = b.rapidoProviderConfigured;
    }
    res.json({ settings: store.settings });
  });

  app.get('/api/admin/staff', requireAdmin, (_req, res) => {
    res.json({ staff: store.staff });
  });

  app.post('/api/admin/staff', requireAdmin, (req, res) => {
    const name = String(req.body?.name || '').trim();
    const role = (['Administrator', 'Hub Operator', 'Quality Desk'].includes(req.body?.role)
      ? req.body.role
      : 'Hub Operator') as 'Administrator' | 'Hub Operator' | 'Quality Desk';
    const phone = String(req.body?.phone || '').trim();
    if (!name || !phone) {
      res.status(400).json({ error: 'Staff name and phone are required.' });
      return;
    }
    const member = {
      id: `STF-${String(store.staff.length + 1).padStart(2, '0')}`,
      name: name.slice(0, 60),
      role,
      phone: store.normalizePhone(phone),
      active: true,
    };
    store.staff.push(member);
    res.status(201).json({ staff: store.staff });
  });

  // Vite Dev Middleware or Static Production Serve
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FreshDrop Laundry server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FreshDrop Laundry server:', err);
  process.exit(1);
});

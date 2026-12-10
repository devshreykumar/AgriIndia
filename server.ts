import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { and, desc, eq, gte, inArray, lte, ne, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  addresses,
  auditLogs,
  commissions,
  machinery,
  marketPrices,
  notifications,
  orderItems,
  orders,
  products,
  quotations,
  refunds,
  rentalBookings,
  reviews,
  sellerOrders,
  supportTickets,
  users,
  verificationRequests,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { calculateCommissionPaise, checkPincodeServiceability } from './src/lib/pricing.ts';
import { requireAuth, requireRole, type AuthRequest } from './src/middleware/auth.ts';

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env['PORT'] || 3000);

// =========================
// PUBLIC CATALOG & INTELLIGENCE
// =========================
app.get('/api/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();
    const [
      productRows,
      machineryRows,
      bookingRows,
      priceRows,
      reviewRows,
      commissionRows,
    ] = await Promise.all([
      db
        .select()
        .from(products)
        .where(and(eq(products.isApproved, true), eq(products.isActive, true)))
        .orderBy(desc(products.createdAt)),
      db.select().from(machinery).orderBy(desc(machinery.createdAt)),
      db.select().from(rentalBookings).orderBy(desc(rentalBookings.createdAt)),
      db.select().from(marketPrices),
      db.select().from(reviews).orderBy(desc(reviews.createdAt)),
      db.select().from(commissions),
    ]);

    const commissionsMap: Record<string, number> = {
      produce: 300,
      essentials: 500,
      machinery: 200,
    };
    for (const row of commissionRows) {
      commissionsMap[row.vertical] = row.rateBps;
    }

    res.json({
      products: productRows.map((p) => ({
        ...p,
        ratingAvg: Number(p.ratingAvg),
      })),
      machinery: machineryRows,
      rentalBookings: bookingRows,
      marketPrices: priceRows,
      reviews: reviewRows,
      commissionsBps: commissionsMap,
      razorpayConfigured: Boolean(process.env['RAZORPAY_KEY_ID'] && process.env['RAZORPAY_KEY_SECRET']),
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Unable to load marketplace catalog.' });
  }
});

app.get('/api/weather', async (req, res) => {
  const state = typeof req.query['state'] === 'string' ? req.query['state'].trim() : 'Odisha';
  const apiKey = process.env['OPENWEATHER_API_KEY'];

  // Configurable integration layer: returns sample forecast when no live key is configured
  if (!apiKey) {
    res.json({
      provider: 'Demonstration Sample Forecast',
      isLive: false,
      region: state,
      current: {
        tempC: state === 'Punjab' ? 19 : 27,
        humidityPct: state === 'Odisha' ? 68 : 54,
        windKmh: 11,
        condition: 'Clear Morning · Light Afternoon Breeze',
        advisory:
          'Favourable window for harvesting ripe vegetables and foliar spraying before 10:00 AM.',
      },
      forecast7Day: [
        { day: 'Thu', highC: 28, lowC: 17, rainMm: 0, note: 'Clear' },
        { day: 'Fri', highC: 29, lowC: 18, rainMm: 0, note: 'Sunny' },
        { day: 'Sat', highC: 27, lowC: 18, rainMm: 4, note: 'Light shower' },
        { day: 'Sun', highC: 26, lowC: 17, rainMm: 8, note: 'Moderate rain' },
        { day: 'Mon', highC: 28, lowC: 16, rainMm: 0, note: 'Dry & breezy' },
        { day: 'Tue', highC: 29, lowC: 17, rainMm: 0, note: 'Clear' },
        { day: 'Wed', highC: 30, lowC: 18, rainMm: 0, note: 'Warm sun' },
      ],
    });
    return;
  }

  try {
    const cityMap: Record<string, string> = {
      Odisha: 'Bhubaneswar,IN',
      Punjab: 'Ludhiana,IN',
      Haryana: 'Karnal,IN',
      Maharashtra: 'Nashik,IN',
      Karnataka: 'Bengaluru,IN',
      'West Bengal': 'Kolkata,IN',
      'Uttar Pradesh': 'Lucknow,IN',
      Gujarat: 'Rajkot,IN',
      'Tamil Nadu': 'Coimbatore,IN',
      'Andhra Pradesh': 'Guntur,IN',
    };
    const q = cityMap[state] ?? 'Bhubaneswar,IN';
    const resp = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(q)}&units=metric&appid=${encodeURIComponent(apiKey)}`,
    );
    if (!resp.ok) throw new Error('Weather API request failed');
    const json = (await resp.json()) as {
      main?: { temp?: number; humidity?: number };
      wind?: { speed?: number };
      weather?: { description?: string }[];
    };
    res.json({
      provider: 'OpenWeather Live API',
      isLive: true,
      region: state,
      current: {
        tempC: Math.round(json.main?.temp ?? 26),
        humidityPct: json.main?.humidity ?? 60,
        windKmh: Math.round((json.wind?.speed ?? 3) * 3.6),
        condition: json.weather?.[0]?.description ?? 'Clear',
        advisory: 'Live weather observation loaded for regional farm planning.',
      },
      forecast7Day: [],
    });
  } catch (err) {
    console.error('Weather fetch error:', err);
    res.status(502).json({ error: 'Live weather provider unavailable.' });
  }
});

// =========================
// AUTHENTICATED USER & WORKSPACE
// =========================
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    // Also load seller orders belonging to this seller (matching user.id or demo persona key for evaluation)
    const sellerKeys = [dbUser.id];
    if (dbUser.activeRole === 'farmer') sellerKeys.push('farmer-ramesh-odisha');
    if (dbUser.activeRole === 'supplier') sellerKeys.push('supplier-kisan-inputs-up');

    const [userAddresses, userNotifications, userVerifications, myProducts, userQuotations, userRefunds] =
      await Promise.all([
        db.select().from(addresses).where(eq(addresses.userId, dbUser.id)).orderBy(desc(addresses.createdAt)),
        db
          .select()
          .from(notifications)
          .where(eq(notifications.userId, dbUser.id))
          .orderBy(desc(notifications.createdAt))
          .limit(20),
        db
          .select()
          .from(verificationRequests)
          .where(eq(verificationRequests.userId, dbUser.id))
          .orderBy(desc(verificationRequests.createdAt)),
        db
          .select()
          .from(products)
          .where(eq(products.sellerUserId, dbUser.id))
          .orderBy(desc(products.createdAt)),
        dbUser.roles.includes('admin')
          ? db.select().from(quotations).orderBy(desc(quotations.createdAt)).limit(30)
          : db
              .select()
              .from(quotations)
              .where(or(eq(quotations.buyerUserId, dbUser.id), inArray(quotations.sellerKey, sellerKeys)))
              .orderBy(desc(quotations.createdAt))
              .limit(30),
        db
          .select()
          .from(refunds)
          .where(eq(refunds.buyerUserId, dbUser.id))
          .orderBy(desc(refunds.createdAt)),
      ]);

    const buyerOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.buyerUserId, dbUser.id))
      .orderBy(desc(orders.createdAt));

    const orderIds = buyerOrders.map((o) => o.id);
    const relatedSellerOrders =
      orderIds.length > 0
        ? await db.select().from(sellerOrders).where(inArray(sellerOrders.orderId, orderIds))
        : [];

    const incomingSellerOrders = await db
      .select()
      .from(sellerOrders)
      .where(inArray(sellerOrders.sellerKey, sellerKeys))
      .orderBy(desc(sellerOrders.createdAt));

    const allSoIds = Array.from(
      new Set([...relatedSellerOrders.map((s) => s.id), ...incomingSellerOrders.map((s) => s.id)]),
    );
    const itemsRows =
      allSoIds.length > 0
        ? await db.select().from(orderItems).where(inArray(orderItems.sellerOrderId, allSoIds))
        : [];

    const hydrateSellerOrder = (so: typeof sellerOrders.$inferSelect) => ({
      ...so,
      items: itemsRows.filter((i) => i.sellerOrderId === so.id),
    });

    res.json({
      user: dbUser,
      addresses: userAddresses,
      notifications: userNotifications,
      verificationRequests: userVerifications,
      myProducts: myProducts.map((p) => ({ ...p, ratingAvg: Number(p.ratingAvg) })),
      buyerOrders: buyerOrders.map((o) => ({
        ...o,
        sellerOrders: relatedSellerOrders
          .filter((so) => so.orderId === o.id)
          .map(hydrateSellerOrder),
      })),
      incomingSellerOrders: incomingSellerOrders.map(hydrateSellerOrder),
      quotations: userQuotations,
      refunds: userRefunds,
    });
  } catch (err) {
    console.error('Error loading user workspace:', err);
    res.status(500).json({ error: 'Unable to load account details.' });
  }
});

const RoleSwitchSchema = z.object({
  role: z.enum(['consumer', 'farmer', 'supplier', 'business_buyer']),
  locationLabel: z.string().min(2).max(120).optional(),
  phone: z.string().max(20).optional(),
});

app.post('/api/me/role', requireAuth, async (req: AuthRequest, res) => {
  const parsed = RoleSwitchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid role selection. Admin privileges cannot be self-assigned.' });
    return;
  }

  try {
    const dbUser = req.dbUser!;
    const nextRoles = Array.from(new Set([...dbUser.roles, parsed.data.role]));
    const [updated] = await db
      .update(users)
      .set({
        activeRole: parsed.data.role,
        roles: nextRoles,
        locationLabel: parsed.data.locationLabel ?? dbUser.locationLabel,
        phone: parsed.data.phone ?? dbUser.phone,
        updatedAt: new Date(),
      })
      .where(eq(users.id, dbUser.id))
      .returning();

    res.json({ user: updated });
  } catch (err) {
    console.error('Role update error:', err);
    res.status(500).json({ error: 'Failed to update profile role.' });
  }
});

const AddressSchema = z.object({
  label: z.string().min(1).max(40),
  recipientName: z.string().min(2).max(100),
  phone: z.string().min(8).max(15),
  line1: z.string().min(3).max(200),
  city: z.string().min(2).max(80),
  district: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian PIN code'),
});

app.post('/api/addresses', requireAuth, async (req: AuthRequest, res) => {
  const parsed = AddressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid address.' });
    return;
  }
  try {
    const [created] = await db
      .insert(addresses)
      .values({ ...parsed.data, userId: req.dbUser!.id, isDefault: true })
      .returning();
    res.status(201).json({ address: created });
  } catch (err) {
    console.error('Create address error:', err);
    res.status(500).json({ error: 'Could not save address.' });
  }
});

const VerificationSchema = z.object({
  targetRole: z.enum(['farmer', 'supplier', 'business_buyer']),
  documentType: z.string().min(3).max(120),
  documentRefMasked: z.string().min(4).max(60),
  location: z.string().min(3).max(120),
});

app.post('/api/verification', requireAuth, async (req: AuthRequest, res) => {
  const parsed = VerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all verification details.' });
    return;
  }

  try {
    const dbUser = req.dbUser!;
    const [created] = await db
      .insert(verificationRequests)
      .values({
        userId: dbUser.id,
        applicantName: dbUser.fullName,
        targetRole: parsed.data.targetRole,
        documentType: parsed.data.documentType,
        documentRefMasked: parsed.data.documentRefMasked,
        location: parsed.data.location,
        status: 'pending_review',
      })
      .returning();

    await db
      .update(users)
      .set({ verificationStatus: 'pending_review', updatedAt: new Date() })
      .where(eq(users.id, dbUser.id));

    await db.insert(notifications).values({
      userId: dbUser.id,
      title: 'Verification Submitted',
      body: `Your ${parsed.data.targetRole} verification document is queued for admin review.`,
      category: 'verification',
    });

    res.status(201).json({ request: created });
  } catch (err) {
    console.error('Verification submit error:', err);
    res.status(500).json({ error: 'Failed to submit verification.' });
  }
});

// =========================
// SELLER CATALOG MANAGEMENT
// =========================
const CreateProductSchema = z.object({
  vertical: z.enum(['produce', 'essentials']),
  categorySlug: z.string().min(2).max(60),
  categoryName: z.string().min(2).max(60),
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(1000),
  priceInr: z.number().positive().max(1000000),
  unit: z.enum(['kg', 'gram', 'quintal', 'tonne', 'litre', 'piece', 'bundle']),
  availableQty: z.number().int().min(1).max(1000000),
  minOrderQty: z.number().int().min(1).max(10000),
  harvestDate: z.string().optional(),
  shelfLifeDays: z.number().int().min(1).max(1000).optional(),
  storageInstructions: z.string().max(300).optional(),
  originState: z.string().min(2).max(60),
  originDistrict: z.string().min(2).max(60),
  isOrganic: z.boolean().default(false),
  isRegulated: z.boolean().default(false),
  regulatoryLicenseRef: z.string().max(100).optional(),
});

app.post(
  '/api/products',
  requireAuth,
  requireRole(['farmer', 'supplier', 'admin']),
  async (req: AuthRequest, res) => {
    const parsed = CreateProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid product fields.' });
      return;
    }

    const data = parsed.data;
    if (data.isRegulated && (!data.regulatoryLicenseRef || data.regulatoryLicenseRef.trim().length < 4)) {
      res.status(400).json({
        error: 'Regulated agricultural products require a valid license reference before listing.',
      });
      return;
    }

    try {
      const dbUser = req.dbUser!;
      const slugBase = data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const imageUrl =
        data.vertical === 'essentials'
          ? '/src/assets/images/farm_essentials_inputs_1796899543467.jpg'
          : data.categorySlug === 'rice' || data.categorySlug === 'wheat' || data.categorySlug === 'millets'
            ? '/src/assets/images/produce_grains_millets_1796899542875.jpg'
            : data.categorySlug === 'spices' || data.categorySlug === 'honey'
              ? '/src/assets/images/produce_spices_honey_1796899540325.jpg'
              : '/src/assets/images/produce_fresh_vegetables_1796899541611.jpg';

      const [created] = await db
        .insert(products)
        .values({
          sellerUserId: dbUser.id,
          sellerKey: dbUser.id,
          sellerName: dbUser.fullName,
          sellerRole: dbUser.activeRole === 'supplier' ? 'supplier' : 'farmer',
          sellerVerified: dbUser.verificationStatus === 'verified',
          vertical: data.vertical,
          categorySlug: data.categorySlug,
          categoryName: data.categoryName,
          slug: `${slugBase}-${Date.now().toString(36)}`,
          title: data.title,
          description: data.description,
          pricePaise: Math.round(data.priceInr * 100),
          gstRateBps: data.vertical === 'essentials' ? 500 : 0,
          unit: data.unit,
          availableQty: data.availableQty,
          minOrderQty: data.minOrderQty,
          harvestDate: data.harvestDate || null,
          shelfLifeDays: data.shelfLifeDays ?? null,
          storageInstructions: data.storageInstructions ?? null,
          originState: data.originState,
          originDistrict: data.originDistrict,
          isOrganic: data.isOrganic,
          isRegulated: data.isRegulated,
          regulatoryLicenseRef: data.regulatoryLicenseRef ?? null,
          isApproved: dbUser.verificationStatus === 'verified' || dbUser.roles.includes('admin'),
          isActive: true,
          isDemo: false,
          ratingAvg: '0.00',
          ratingCount: 0,
          imageUrl,
        })
        .returning();

      res.status(201).json({ product: { ...created, ratingAvg: Number(created.ratingAvg) } });
    } catch (err) {
      console.error('Create product error:', err);
      res.status(500).json({ error: 'Unable to publish listing.' });
    }
  },
);

app.patch(
  '/api/products/:id/stock',
  requireAuth,
  requireRole(['farmer', 'supplier', 'admin']),
  async (req: AuthRequest, res) => {
    const qty = Number(req.body?.availableQty);
    if (!Number.isInteger(qty) || qty < 0 || qty > 1000000) {
      res.status(400).json({ error: 'Stock quantity must be a non-negative integer.' });
      return;
    }
    try {
      const dbUser = req.dbUser!;
      const [existing] = await db.select().from(products).where(eq(products.id, req.params['id']!));
      if (!existing) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      if (existing.sellerUserId !== dbUser.id && !dbUser.roles.includes('admin')) {
        res.status(403).json({ error: 'You may only update inventory for your own listings.' });
        return;
      }
      const [updated] = await db
        .update(products)
        .set({ availableQty: qty, updatedAt: new Date() })
        .where(eq(products.id, existing.id))
        .returning();
      res.json({ product: updated });
    } catch (err) {
      console.error('Stock update error:', err);
      res.status(500).json({ error: 'Failed to update stock.' });
    }
  },
);

// =========================
// ATOMIC CHECKOUT & RAZORPAY TEST INTEGRATION
// =========================
const OrderRequestSchema = z.object({
  shippingAddress: AddressSchema,
  paymentMethod: z.enum(['demo_test', 'razorpay_test', 'cod']),
  couponCode: z.string().max(40).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1).max(10000),
      }),
    )
    .min(1),
});

app.post('/api/orders', requireAuth, async (req: AuthRequest, res) => {
  const parsed = OrderRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid checkout payload.' });
    return;
  }

  const { shippingAddress, paymentMethod, couponCode, items } = parsed.data;
  const serviceInfo = checkPincodeServiceability(shippingAddress.pincode);
  if (!serviceInfo.serviceable) {
    res.status(400).json({ error: `PIN ${shippingAddress.pincode}: ${serviceInfo.zoneName}` });
    return;
  }
  if (paymentMethod === 'cod' && !serviceInfo.codAvailable) {
    res.status(400).json({ error: 'Cash on Delivery is not available for this PIN code.' });
    return;
  }

  try {
    const dbUser = req.dbUser!;
    const commissionRows = await db.select().from(commissions);
    const commMap: Record<string, number> = { produce: 300, essentials: 500, machinery: 200 };
    for (const c of commissionRows) commMap[c.vertical] = c.rateBps;

    const createdOrder = await db.transaction(async (tx) => {
      let subtotalPaise = 0;
      let taxPaise = 0;

      const bySeller = new Map<
        string,
        {
          sellerName: string;
          vertical: 'produce' | 'essentials' | 'machinery';
          grossPaise: number;
          items: {
            productId: string;
            productTitle: string;
            unit: string;
            unitPricePaise: number;
            quantity: number;
            lineTotalPaise: number;
          }[];
        }
      >();

      for (const reqItem of items) {
        const [prod] = await tx
          .select()
          .from(products)
          .where(and(eq(products.id, reqItem.productId), eq(products.isApproved, true), eq(products.isActive, true)));

        if (!prod) {
          throw new Error('One or more items are no longer available.');
        }
        if (reqItem.quantity < prod.minOrderQty) {
          throw new Error(`Minimum order quantity for ${prod.title} is ${prod.minOrderQty} ${prod.unit}.`);
        }

        // Atomic non-negative inventory decrement
        const updatedInv = await tx
          .update(products)
          .set({
            availableQty: sql`${products.availableQty} - ${reqItem.quantity}`,
            updatedAt: new Date(),
          })
          .where(and(eq(products.id, prod.id), gte(products.availableQty, reqItem.quantity)))
          .returning();

        if (updatedInv.length === 0) {
          throw new Error(`Insufficient stock for ${prod.title}.`);
        }

        const lineTotalPaise = prod.pricePaise * reqItem.quantity;
        subtotalPaise += lineTotalPaise;
        taxPaise += Math.round((lineTotalPaise * prod.gstRateBps) / 10000);

        const group = bySeller.get(prod.sellerKey) ?? {
          sellerName: prod.sellerName,
          vertical: prod.vertical as 'produce' | 'essentials' | 'machinery',
          grossPaise: 0,
          items: [],
        };
        group.grossPaise += lineTotalPaise;
        group.items.push({
          productId: prod.id,
          productTitle: prod.title,
          unit: prod.unit,
          unitPricePaise: prod.pricePaise,
          quantity: reqItem.quantity,
          lineTotalPaise,
        });
        bySeller.set(prod.sellerKey, group);
      }

      let discountPaise = 0;
      const code = (couponCode ?? '').trim().toUpperCase();
      if (code === 'KISAN50' && subtotalPaise >= 50000) {
        discountPaise = 5000;
      } else if (code === 'FRESH10' && subtotalPaise >= 100000) {
        discountPaise = Math.min(15000, Math.round(subtotalPaise * 0.1));
      }

      const shippingPaise = subtotalPaise >= 99900 ? 0 : serviceInfo.baseShippingPaise;
      const totalPaise = Math.max(0, subtotalPaise - discountPaise + taxPaise + shippingPaise);
      const orderNumber = `AGRI-${Math.floor(100000 + Math.random() * 900000)}`;

      const isRazorpay = paymentMethod === 'razorpay_test';
      const [insertedOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          buyerUserId: dbUser.id,
          buyerName: dbUser.fullName,
          shippingAddress,
          couponCode: code || null,
          subtotalPaise,
          discountPaise,
          taxPaise,
          shippingPaise,
          totalPaise,
          paymentMethod,
          paymentStatus: isRazorpay ? 'pending' : paymentMethod === 'cod' ? 'cod_pending' : 'captured_demo',
          overallStatus: isRazorpay ? 'pending_payment' : 'order_confirmed',
          isDemo: paymentMethod === 'demo_test',
        })
        .returning();

      const sellerOrderRecords = [];
      for (const [sellerKey, group] of bySeller.entries()) {
        const comm = calculateCommissionPaise(group.grossPaise, group.vertical, commMap);
        const [so] = await tx
          .insert(sellerOrders)
          .values({
            orderId: insertedOrder.id,
            sellerKey,
            sellerName: group.sellerName,
            grossPaise: group.grossPaise,
            commissionRateBps: comm.rateBps,
            commissionPaise: comm.commissionPaise,
            netEarningsPaise: comm.netPaise,
            settlementStatus: 'disabled_demo',
            status: isRazorpay ? 'pending_payment' : 'order_confirmed',
            trackingCode: `SIM-TRK-${Math.floor(10000 + Math.random() * 90000)}`,
            estimatedDelivery: `${serviceInfo.estimatedDaysLabel} (Simulated MVP Logistics)`,
          })
          .returning();

        const insertedItems = await tx
          .insert(orderItems)
          .values(group.items.map((it) => ({ ...it, sellerOrderId: so.id })))
          .returning();

        sellerOrderRecords.push({ ...so, items: insertedItems });
      }

      await tx.insert(notifications).values({
        userId: dbUser.id,
        title: `Order ${orderNumber} Placed`,
        body: `Total ${Math.round(totalPaise / 100)} INR · Split across ${sellerOrderRecords.length} seller fulfillment record(s).`,
        category: 'order',
      });

      return { ...insertedOrder, sellerOrders: sellerOrderRecords };
    });

    // Optional real Razorpay test-mode order creation when server secrets are configured
    if (paymentMethod === 'razorpay_test') {
      const rzpId = process.env['RAZORPAY_KEY_ID'];
      const rzpSecret = process.env['RAZORPAY_KEY_SECRET'];
      if (!rzpId || !rzpSecret) {
        res.status(503).json({
          error: 'Razorpay test credentials are not configured on the server. Use Test-Mode Simulation or COD.',
        });
        return;
      }
      const auth = Buffer.from(`${rzpId}:${rzpSecret}`).toString('base64');
      const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: createdOrder.totalPaise,
          currency: 'INR',
          receipt: createdOrder.orderNumber,
        }),
      });
      if (!rzpResp.ok) {
        res.status(502).json({ error: 'Razorpay test order creation failed.' });
        return;
      }
      const rzpOrder = (await rzpResp.json()) as { id: string };
      res.status(201).json({ order: createdOrder, razorpayOrderId: rzpOrder.id, razorpayKeyId: rzpId });
      return;
    }

    res.status(201).json({ order: createdOrder });
  } catch (err) {
    console.error('Checkout transaction error:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'Checkout failed.' });
  }
});

app.post('/api/payments/razorpay/verify', requireAuth, async (req: AuthRequest, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body ?? {};
  const secret = process.env['RAZORPAY_KEY_SECRET'];
  if (!secret || !orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    res.status(400).json({ error: 'Invalid verification payload.' });
    return;
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expected !== razorpay_signature) {
    res.status(400).json({ error: 'Invalid payment signature.' });
    return;
  }

  await db
    .update(orders)
    .set({ paymentStatus: 'captured', overallStatus: 'order_confirmed' })
    .where(and(eq(orders.id, orderId), eq(orders.buyerUserId, req.dbUser!.id)));
  await db
    .update(sellerOrders)
    .set({ status: 'order_confirmed' })
    .where(eq(sellerOrders.orderId, orderId));

  res.json({ verified: true });
});

app.patch(
  '/api/seller-orders/:id/status',
  requireAuth,
  requireRole(['farmer', 'supplier', 'admin']),
  async (req: AuthRequest, res) => {
    const statusSchema = z.enum([
      'order_confirmed',
      'preparing_order',
      'ready_for_pickup',
      'picked_up',
      'in_transit',
      'out_for_delivery',
      'delivered',
      'cancelled',
    ]);
    const parsed = statusSchema.safeParse(req.body?.status);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    try {
      const dbUser = req.dbUser!;
      const [so] = await db.select().from(sellerOrders).where(eq(sellerOrders.id, req.params['id']!));
      if (!so) {
        res.status(404).json({ error: 'Seller order not found.' });
        return;
      }

      const allowedKeys = new Set([dbUser.id, 'farmer-ramesh-odisha', 'supplier-kisan-inputs-up']);
      if (!allowedKeys.has(so.sellerKey) && !dbUser.roles.includes('admin')) {
        res.status(403).json({ error: 'You cannot update another seller’s order.' });
        return;
      }

      const [updated] = await db
        .update(sellerOrders)
        .set({ status: parsed.data })
        .where(eq(sellerOrders.id, so.id))
        .returning();
      await db.update(orders).set({ overallStatus: parsed.data }).where(eq(orders.id, so.orderId));

      res.json({ sellerOrder: updated });
    } catch (err) {
      console.error('Status update error:', err);
      res.status(500).json({ error: 'Could not update fulfillment status.' });
    }
  },
);

// =========================
// RENTALS, QUOTATIONS, REVIEWS, REFUNDS & SUPPORT
// =========================
const RentalSchema = z.object({
  machineryId: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  includesOperator: z.boolean().default(false),
  pickupOrDelivery: z.enum(['pickup', 'delivery']).default('pickup'),
});

app.post('/api/rentals', requireAuth, async (req: AuthRequest, res) => {
  const parsed = RentalSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid rental booking dates.' });
    return;
  }

  const { machineryId, startDate, endDate, includesOperator, pickupOrDelivery } = parsed.data;
  if (new Date(endDate) < new Date(startDate)) {
    res.status(400).json({ error: 'End date must be on or after start date.' });
    return;
  }

  try {
    const dbUser = req.dbUser!;
    const booking = await db.transaction(async (tx) => {
      const [equip] = await tx.select().from(machinery).where(eq(machinery.id, machineryId));
      if (!equip || !equip.isForRent) {
        throw new Error('Selected equipment is not available for rental.');
      }

      const overlapping = await tx
        .select()
        .from(rentalBookings)
        .where(
          and(
            eq(rentalBookings.machineryId, machineryId),
            ne(rentalBookings.status, 'cancelled'),
            lte(rentalBookings.startDate, endDate),
            gte(rentalBookings.endDate, startDate),
          ),
        );

      if (overlapping.length > 0) {
        throw new Error('Selected dates overlap with an existing confirmed rental booking.');
      }

      const days = Math.max(
        1,
        Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1,
      );
      const totalPaise = days * (equip.dailyRatePaise ?? 250000);

      const [created] = await tx
        .insert(rentalBookings)
        .values({
          machineryId: equip.id,
          machineryTitle: equip.title,
          renterUserId: dbUser.id,
          renterName: dbUser.fullName,
          startDate,
          endDate,
          includesOperator,
          pickupOrDelivery,
          totalPaise,
          depositPaise: equip.securityDepositPaise,
          status: 'confirmed',
        })
        .returning();

      return created;
    });

    res.status(201).json({ booking });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Rental booking failed.' });
  }
});

app.post('/api/quotations', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    targetType: z.enum(['produce_bulk', 'machinery']),
    targetTitle: z.string().min(2).max(160),
    sellerKey: z.string().min(2).max(120),
    requestedQty: z.number().int().min(1).max(1000000),
    unit: z.string().min(1).max(30),
    targetPriceInr: z.number().positive().optional(),
    recurringFrequency: z.string().max(60).optional(),
    notes: z.string().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete quotation quantity and details.' });
    return;
  }

  try {
    const dbUser = req.dbUser!;
    const [created] = await db
      .insert(quotations)
      .values({
        buyerUserId: dbUser.id,
        buyerName: dbUser.fullName,
        targetType: parsed.data.targetType,
        targetTitle: parsed.data.targetTitle,
        sellerKey: parsed.data.sellerKey,
        requestedQty: parsed.data.requestedQty,
        unit: parsed.data.unit,
        targetPricePaise: parsed.data.targetPriceInr
          ? Math.round(parsed.data.targetPriceInr * 100)
          : null,
        recurringFrequency: parsed.data.recurringFrequency ?? null,
        notes: parsed.data.notes ?? null,
        status: 'pending',
      })
      .returning();
    res.status(201).json({ quotation: created });
  } catch (err) {
    console.error('Quotation error:', err);
    res.status(500).json({ error: 'Could not submit quotation request.' });
  }
});

app.post('/api/reviews', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    productId: z.string().uuid(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().min(3).max(600),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a rating (1–5) and short review comment.' });
    return;
  }

  try {
    const [created] = await db
      .insert(reviews)
      .values({
        productId: parsed.data.productId,
        buyerName: req.dbUser!.fullName,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        isDemo: false,
      })
      .returning();
    res.status(201).json({ review: created });
  } catch (err) {
    console.error('Review error:', err);
    res.status(500).json({ error: 'Could not save review.' });
  }
});

app.post('/api/refunds', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    orderNumber: z.string().min(3).max(40),
    amountPaise: z.number().int().positive(),
    reason: z.string().min(5).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide order number and valid reason.' });
    return;
  }
  try {
    const [created] = await db
      .insert(refunds)
      .values({
        orderNumber: parsed.data.orderNumber,
        buyerUserId: req.dbUser!.id,
        buyerName: req.dbUser!.fullName,
        amountPaise: parsed.data.amountPaise,
        reason: parsed.data.reason,
        status: 'requested',
      })
      .returning();
    res.status(201).json({ refund: created });
  } catch (err) {
    console.error('Refund error:', err);
    res.status(500).json({ error: 'Could not file refund request.' });
  }
});

app.post('/api/support', async (req, res) => {
  const schema = z.object({
    contactEmail: z.string().email().optional(),
    category: z.string().min(2).max(80),
    subject: z.string().min(3).max(160),
    message: z.string().min(5).max(1200),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Complete subject, category, and message.' });
    return;
  }
  try {
    const [created] = await db
      .insert(supportTickets)
      .values({
        contactEmail: parsed.data.contactEmail ?? null,
        category: parsed.data.category,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: 'open',
      })
      .returning();
    res.status(201).json({ ticket: created });
  } catch (err) {
    console.error('Support ticket error:', err);
    res.status(500).json({ error: 'Could not submit support ticket.' });
  }
});

// =========================
// ADMIN MODERATION & GOVERNANCE
// =========================
app.get('/api/admin/overview', requireAuth, requireRole(['admin']), async (_req, res) => {
  try {
    const [
      allUsers,
      allProducts,
      allOrders,
      allVerifications,
      allRefunds,
      allTickets,
      allLogs,
    ] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(products).orderBy(desc(products.createdAt)),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(verificationRequests).orderBy(desc(verificationRequests.createdAt)),
      db.select().from(refunds).orderBy(desc(refunds.createdAt)),
      db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt)),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(40),
    ]);

    res.json({
      users: allUsers,
      products: allProducts.map((p) => ({ ...p, ratingAvg: Number(p.ratingAvg) })),
      orders: allOrders,
      verifications: allVerifications,
      refunds: allRefunds,
      tickets: allTickets,
      auditLogs: allLogs,
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({ error: 'Unable to load admin console.' });
  }
});

app.patch('/api/admin/verifications/:id', requireAuth, requireRole(['admin']), async (req: AuthRequest, res) => {
  const status = req.body?.status;
  if (status !== 'verified' && status !== 'rejected') {
    res.status(400).json({ error: 'Status must be verified or rejected.' });
    return;
  }
  try {
    const [updated] = await db
      .update(verificationRequests)
      .set({ status, updatedAt: new Date() })
      .where(eq(verificationRequests.id, req.params['id']!))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Verification request not found.' });
      return;
    }

    await db
      .update(users)
      .set({ verificationStatus: status, updatedAt: new Date() })
      .where(eq(users.id, updated.userId));

    if (status === 'verified') {
      await db
        .update(products)
        .set({ sellerVerified: true, isApproved: true })
        .where(eq(products.sellerUserId, updated.userId));
    }

    await db.insert(auditLogs).values({
      actorEmail: req.dbUser!.email,
      action: `verification_${status}`,
      entityType: 'verification_request',
      entityId: updated.id,
      details: { applicant: updated.applicantName, targetRole: updated.targetRole },
    });

    res.json({ verification: updated });
  } catch (err) {
    console.error('Admin verification update error:', err);
    res.status(500).json({ error: 'Could not update verification.' });
  }
});

app.patch('/api/admin/products/:id/approve', requireAuth, requireRole(['admin']), async (req: AuthRequest, res) => {
  const approved = Boolean(req.body?.isApproved);
  try {
    const [updated] = await db
      .update(products)
      .set({ isApproved: approved, updatedAt: new Date() })
      .where(eq(products.id, req.params['id']!))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    await db.insert(auditLogs).values({
      actorEmail: req.dbUser!.email,
      action: approved ? 'product_approved' : 'product_rejected',
      entityType: 'product',
      entityId: updated.id,
      details: { title: updated.title },
    });
    res.json({ product: updated });
  } catch (err) {
    console.error('Admin product approval error:', err);
    res.status(500).json({ error: 'Failed to update product status.' });
  }
});

app.patch('/api/admin/commissions', requireAuth, requireRole(['admin']), async (req: AuthRequest, res) => {
  const schema = z.object({
    vertical: z.enum(['produce', 'essentials', 'machinery']),
    rateBps: z.number().int().min(0).max(2500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Commission rate must be between 0% and 25%.' });
    return;
  }
  try {
    const [updated] = await db
      .insert(commissions)
      .values({ vertical: parsed.data.vertical, rateBps: parsed.data.rateBps, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: commissions.vertical,
        set: { rateBps: parsed.data.rateBps, updatedAt: new Date() },
      })
      .returning();

    await db.insert(auditLogs).values({
      actorEmail: req.dbUser!.email,
      action: 'commission_updated',
      entityType: 'commission',
      entityId: updated.vertical,
      details: { rateBps: updated.rateBps },
    });
    res.json({ commission: updated });
  } catch (err) {
    console.error('Commission update error:', err);
    res.status(500).json({ error: 'Failed to update commission.' });
  }
});

app.patch('/api/admin/refunds/:id', requireAuth, requireRole(['admin']), async (req: AuthRequest, res) => {
  const status = req.body?.status;
  if (!['approved', 'processed', 'rejected'].includes(status)) {
    res.status(400).json({ error: 'Invalid refund status.' });
    return;
  }
  try {
    const [updated] = await db
      .update(refunds)
      .set({ status })
      .where(eq(refunds.id, req.params['id']!))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Refund not found.' });
      return;
    }
    await db.insert(auditLogs).values({
      actorEmail: req.dbUser!.email,
      action: `refund_${status}`,
      entityType: 'refund',
      entityId: updated.id,
      details: { orderNumber: updated.orderNumber },
    });
    res.json({ refund: updated });
  } catch (err) {
    console.error('Refund status error:', err);
    res.status(500).json({ error: 'Could not update refund.' });
  }
});

app.patch('/api/admin/users/:id/suspend', requireAuth, requireRole(['admin']), async (req: AuthRequest, res) => {
  const isSuspended = Boolean(req.body?.isSuspended);
  try {
    const [updated] = await db
      .update(users)
      .set({ isSuspended, updatedAt: new Date() })
      .where(eq(users.id, req.params['id']!))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await db.insert(auditLogs).values({
      actorEmail: req.dbUser!.email,
      action: isSuspended ? 'user_suspended' : 'user_restored',
      entityType: 'user',
      entityId: updated.id,
      details: { email: updated.email },
    });
    res.json({ user: updated });
  } catch (err) {
    console.error('Suspend user error:', err);
    res.status(500).json({ error: 'Could not update user status.' });
  }
});

// =========================
// VITE DEV MIDDLEWARE / PRODUCTION STATIC HOSTING
// =========================
async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriIndia server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

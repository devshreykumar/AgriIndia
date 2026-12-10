import {
  bigint,
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  activeRole: text('active_role').notNull().default('consumer'),
  roles: text('roles').array().notNull().default(['consumer']),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  locationLabel: text('location_label').notNull().default('India'),
  verificationStatus: text('verification_status').notNull().default('not_submitted'),
  isSuspended: boolean('is_suspended').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const farmerProfiles = pgTable('farmer_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  farmName: text('farm_name').notNull(),
  farmSizeAcres: numeric('farm_size_acres', { precision: 8, scale: 2 }),
  state: text('state').notNull(),
  district: text('district').notNull(),
  pincode: text('pincode').notNull(),
  primaryCrops: text('primary_crops').array().notNull().default([]),
  isOrganicCertified: boolean('is_organic_certified').notNull().default(false),
  verificationStatus: text('verification_status').notNull().default('not_submitted'),
  bio: text('bio'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const supplierProfiles = pgTable('supplier_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  businessName: text('business_name').notNull(),
  gstin: text('gstin'),
  licenseNumber: text('license_number'),
  state: text('state').notNull(),
  district: text('district').notNull(),
  pincode: text('pincode').notNull(),
  verificationStatus: text('verification_status').notNull().default('not_submitted'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const verificationRequests = pgTable('verification_requests', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  applicantName: text('applicant_name').notNull(),
  targetRole: text('target_role').notNull(),
  documentType: text('document_type').notNull(),
  documentRefMasked: text('document_ref_masked').notNull(),
  location: text('location').notNull(),
  status: text('status').notNull().default('pending_review'),
  reviewerNotes: text('reviewer_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const addresses = pgTable('addresses', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  label: text('label').notNull().default('Home'),
  recipientName: text('recipient_name').notNull(),
  phone: text('phone').notNull(),
  line1: text('line1').notNull(),
  city: text('city').notNull(),
  district: text('district').notNull(),
  state: text('state').notNull(),
  pincode: text('pincode').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  vertical: text('vertical').notNull(),
  isRegulated: boolean('is_regulated').notNull().default(false),
});

export const products = pgTable('products', {
  id: uuid('id').defaultRandom().primaryKey(),
  sellerUserId: uuid('seller_user_id').references(() => users.id, { onDelete: 'set null' }),
  sellerKey: text('seller_key').notNull(),
  sellerName: text('seller_name').notNull(),
  sellerRole: text('seller_role').notNull().default('farmer'),
  sellerVerified: boolean('seller_verified').notNull().default(true),
  vertical: text('vertical').notNull().default('produce'),
  categorySlug: text('category_slug').notNull(),
  categoryName: text('category_name').notNull(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  pricePaise: bigint('price_paise', { mode: 'number' }).notNull(),
  mrpPaise: bigint('mrp_paise', { mode: 'number' }),
  gstRateBps: integer('gst_rate_bps').notNull().default(0),
  unit: text('unit').notNull().default('kg'),
  availableQty: integer('available_qty').notNull().default(0),
  minOrderQty: integer('min_order_qty').notNull().default(1),
  harvestDate: date('harvest_date'),
  shelfLifeDays: integer('shelf_life_days'),
  storageInstructions: text('storage_instructions'),
  originState: text('origin_state').notNull(),
  originDistrict: text('origin_district').notNull(),
  isOrganic: boolean('is_organic').notNull().default(false),
  isRegulated: boolean('is_regulated').notNull().default(false),
  regulatoryLicenseRef: text('regulatory_license_ref'),
  isApproved: boolean('is_approved').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(false),
  ratingAvg: numeric('rating_avg', { precision: 3, scale: 2 }).notNull().default('4.80'),
  ratingCount: integer('rating_count').notNull().default(0),
  imageUrl: text('image_url').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const machinery = pgTable('machinery', {
  id: uuid('id').defaultRandom().primaryKey(),
  supplierKey: text('supplier_key').notNull(),
  supplierName: text('supplier_name').notNull(),
  supplierVerified: boolean('supplier_verified').notNull().default(true),
  title: text('title').notNull(),
  machineryType: text('machinery_type').notNull(),
  brand: text('brand').notNull(),
  model: text('model').notNull(),
  manufacturingYear: integer('manufacturing_year').notNull(),
  horsepower: integer('horsepower'),
  fuelType: text('fuel_type'),
  condition: text('condition').notNull().default('new'),
  salePricePaise: bigint('sale_price_paise', { mode: 'number' }),
  isForSale: boolean('is_for_sale').notNull().default(true),
  isForRent: boolean('is_for_rent').notNull().default(true),
  hourlyRatePaise: bigint('hourly_rate_paise', { mode: 'number' }),
  dailyRatePaise: bigint('daily_rate_paise', { mode: 'number' }),
  weeklyRatePaise: bigint('weekly_rate_paise', { mode: 'number' }),
  securityDepositPaise: bigint('security_deposit_paise', { mode: 'number' }).notNull().default(0),
  operatorAvailable: boolean('operator_available').notNull().default(false),
  state: text('state').notNull(),
  district: text('district').notNull(),
  warrantyInfo: text('warranty_info').notNull(),
  imageUrl: text('image_url').notNull(),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const rentalBookings = pgTable('rental_bookings', {
  id: uuid('id').defaultRandom().primaryKey(),
  machineryId: uuid('machinery_id')
    .notNull()
    .references(() => machinery.id, { onDelete: 'cascade' }),
  machineryTitle: text('machinery_title').notNull(),
  renterUserId: uuid('renter_user_id').references(() => users.id, { onDelete: 'set null' }),
  renterName: text('renter_name').notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  includesOperator: boolean('includes_operator').notNull().default(false),
  pickupOrDelivery: text('pickup_or_delivery').notNull().default('pickup'),
  totalPaise: bigint('total_paise', { mode: 'number' }).notNull(),
  depositPaise: bigint('deposit_paise', { mode: 'number' }).notNull().default(0),
  status: text('status').notNull().default('confirmed'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const commissions = pgTable('commissions', {
  id: uuid('id').defaultRandom().primaryKey(),
  vertical: text('vertical').notNull().unique(),
  rateBps: integer('rate_bps').notNull().default(300),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  buyerUserId: uuid('buyer_user_id').references(() => users.id, { onDelete: 'set null' }),
  buyerName: text('buyer_name').notNull(),
  shippingAddress: jsonb('shipping_address').notNull(),
  couponCode: text('coupon_code'),
  subtotalPaise: bigint('subtotal_paise', { mode: 'number' }).notNull(),
  discountPaise: bigint('discount_paise', { mode: 'number' }).notNull().default(0),
  taxPaise: bigint('tax_paise', { mode: 'number' }).notNull().default(0),
  shippingPaise: bigint('shipping_paise', { mode: 'number' }).notNull().default(0),
  totalPaise: bigint('total_paise', { mode: 'number' }).notNull(),
  paymentMethod: text('payment_method').notNull(),
  paymentStatus: text('payment_status').notNull().default('captured'),
  overallStatus: text('overall_status').notNull().default('order_confirmed'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sellerOrders = pgTable('seller_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  sellerKey: text('seller_key').notNull(),
  sellerName: text('seller_name').notNull(),
  grossPaise: bigint('gross_paise', { mode: 'number' }).notNull(),
  commissionRateBps: integer('commission_rate_bps').notNull().default(300),
  commissionPaise: bigint('commission_paise', { mode: 'number' }).notNull().default(0),
  netEarningsPaise: bigint('net_earnings_paise', { mode: 'number' }).notNull().default(0),
  settlementStatus: text('settlement_status').notNull().default('disabled_demo'),
  status: text('status').notNull().default('order_confirmed'),
  trackingCode: text('tracking_code').notNull(),
  estimatedDelivery: text('estimated_delivery').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  sellerOrderId: uuid('seller_order_id')
    .notNull()
    .references(() => sellerOrders.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
  productTitle: text('product_title').notNull(),
  unit: text('unit').notNull(),
  unitPricePaise: bigint('unit_price_paise', { mode: 'number' }).notNull(),
  quantity: integer('quantity').notNull(),
  lineTotalPaise: bigint('line_total_paise', { mode: 'number' }).notNull(),
});

export const quotations = pgTable('quotations', {
  id: uuid('id').defaultRandom().primaryKey(),
  buyerUserId: uuid('buyer_user_id').references(() => users.id, { onDelete: 'set null' }),
  buyerName: text('buyer_name').notNull(),
  targetType: text('target_type').notNull(), // produce_bulk | machinery
  targetTitle: text('target_title').notNull(),
  sellerKey: text('seller_key').notNull(),
  requestedQty: integer('requested_qty').notNull(),
  unit: text('unit').notNull().default('kg'),
  targetPricePaise: bigint('target_price_paise', { mode: 'number' }),
  recurringFrequency: text('recurring_frequency'),
  notes: text('notes'),
  status: text('status').notNull().default('pending'),
  sellerQuotePaise: bigint('seller_quote_paise', { mode: 'number' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const reviews = pgTable('reviews', {
  id: uuid('id').defaultRandom().primaryKey(),
  productId: uuid('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  buyerName: text('buyer_name').notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const refunds = pgTable('refunds', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderNumber: text('order_number').notNull(),
  buyerUserId: uuid('buyer_user_id').references(() => users.id, { onDelete: 'set null' }),
  buyerName: text('buyer_name').notNull(),
  amountPaise: bigint('amount_paise', { mode: 'number' }).notNull(),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('requested'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const supportTickets = pgTable('support_tickets', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  contactEmail: text('contact_email'),
  category: text('category').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('open'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  category: text('category').notNull().default('system'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const marketPrices = pgTable('market_prices', {
  id: uuid('id').defaultRandom().primaryKey(),
  cropName: text('crop_name').notNull(),
  state: text('state').notNull(),
  district: text('district').notNull(),
  mandiName: text('mandi_name').notNull(),
  minPricePaise: bigint('min_price_paise', { mode: 'number' }).notNull(),
  maxPricePaise: bigint('max_price_paise', { mode: 'number' }).notNull(),
  modalPricePaise: bigint('modal_price_paise', { mode: 'number' }).notNull(),
  priceDate: date('price_date').notNull(),
  sourceLabel: text('source_label').notNull().default('Sample Demonstration Data'),
});

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  details: jsonb('details').notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

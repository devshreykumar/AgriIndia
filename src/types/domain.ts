export type AppRole = 'farmer' | 'consumer' | 'supplier' | 'business_buyer' | 'admin';
export type VerificationStatus = 'not_submitted' | 'pending_review' | 'verified' | 'rejected';
export type MarketplaceVertical = 'produce' | 'essentials' | 'machinery';
export type SellingUnit = 'kg' | 'gram' | 'quintal' | 'tonne' | 'litre' | 'piece' | 'bundle';
export type OrderStatus =
  | 'pending_payment'
  | 'order_confirmed'
  | 'preparing_order'
  | 'ready_for_pickup'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'refund_requested'
  | 'refunded';

export type LanguageCode = 'en' | 'hi' | 'or';

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  phone?: string | null;
  roles: AppRole[];
  activeRole: AppRole;
  verificationStatus: VerificationStatus;
  locationLabel: string;
  preferredLanguage: LanguageCode;
  isSuspended?: boolean;
}

export interface Product {
  id: string;
  slug: string;
  sellerKey: string;
  sellerName: string;
  sellerRole: 'farmer' | 'supplier';
  sellerVerified: boolean;
  vertical: MarketplaceVertical;
  categorySlug: string;
  categoryName: string;
  title: string;
  description: string;
  pricePaise: number;
  mrpPaise?: number | null;
  gstRateBps: number;
  unit: SellingUnit;
  availableQty: number;
  minOrderQty: number;
  harvestDate?: string | null;
  shelfLifeDays?: number | null;
  storageInstructions?: string | null;
  originState: string;
  originDistrict: string;
  isOrganic: boolean;
  isRegulated: boolean;
  regulatoryLicenseRef?: string | null;
  isApproved: boolean;
  isActive: boolean;
  ratingAvg: number;
  ratingCount: number;
  imageUrl: string;
  isDemo: boolean;
}

export interface MachineryListing {
  id: string;
  supplierKey: string;
  supplierName: string;
  supplierVerified: boolean;
  title: string;
  machineryType: string;
  brand: string;
  model: string;
  manufacturingYear: number;
  horsepower?: number | null;
  fuelType?: string | null;
  condition: 'new' | 'used';
  salePricePaise?: number | null;
  isForSale: boolean;
  isForRent: boolean;
  hourlyRatePaise?: number | null;
  dailyRatePaise?: number | null;
  weeklyRatePaise?: number | null;
  securityDepositPaise: number;
  operatorAvailable: boolean;
  state: string;
  district: string;
  warrantyInfo: string;
  imageUrl: string;
  isDemo: boolean;
}

export interface RentalBooking {
  id: string;
  machineryId: string;
  machineryTitle: string;
  renterName: string;
  startDate: string;
  endDate: string;
  includesOperator: boolean;
  pickupOrDelivery: string;
  totalPaise: number;
  depositPaise: number;
  status: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Address {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface SellerOrderRecord {
  id: string;
  orderId: string;
  sellerKey: string;
  sellerName: string;
  grossPaise: number;
  commissionRateBps: number;
  commissionPaise: number;
  netEarningsPaise: number;
  settlementStatus: string;
  status: OrderStatus;
  trackingCode: string;
  estimatedDelivery: string;
  items: {
    id: string;
    productId: string | null;
    productTitle: string;
    unit: string;
    unitPricePaise: number;
    quantity: number;
    lineTotalPaise: number;
  }[];
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  buyerName: string;
  createdAt: string;
  shippingAddress: Address;
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  shippingPaise: number;
  totalPaise: number;
  paymentMethod: string;
  paymentStatus: string;
  overallStatus: OrderStatus;
  sellerOrders: SellerOrderRecord[];
  isDemo: boolean;
}

export interface MandiPriceRow {
  id: string;
  cropName: string;
  state: string;
  district: string;
  mandiName: string;
  minPricePaise: number;
  maxPricePaise: number;
  modalPricePaise: number;
  priceDate: string;
  sourceLabel: string;
}

export interface ReviewItem {
  id: string;
  productId: string;
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: string;
  isDemo: boolean;
}

export interface VerificationRequestItem {
  id: string;
  userId: string;
  applicantName: string;
  targetRole: string;
  documentType: string;
  documentRefMasked: string;
  location: string;
  status: VerificationStatus;
  createdAt: string;
}

export interface QuotationItem {
  id: string;
  buyerName: string;
  targetType: string;
  targetTitle: string;
  sellerKey: string;
  requestedQty: number;
  unit: string;
  targetPricePaise: number | null;
  recurringFrequency: string | null;
  notes: string | null;
  status: string;
  sellerQuotePaise: number | null;
  createdAt: string;
}

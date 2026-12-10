import type { CartItem, MarketplaceVertical } from '@/types/domain';

export interface CartTotals {
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  shippingPaise: number;
  totalPaise: number;
}

export interface DeliveryZoneInfo {
  serviceable: boolean;
  zoneName: string;
  baseShippingPaise: number;
  estimatedDaysLabel: string;
  codAvailable: boolean;
  coldChainSupported: boolean;
}

const SERVICEABLE_PREFIXES: Record<string, DeliveryZoneInfo> = {
  '75': {
    serviceable: true,
    zoneName: 'Odisha (Bhubaneswar & Cuttack Belt)',
    baseShippingPaise: 3900,
    estimatedDaysLabel: '1–3 days',
    codAvailable: true,
    coldChainSupported: true,
  },
  '14': {
    serviceable: true,
    zoneName: 'Punjab (Ludhiana Agri Corridor)',
    baseShippingPaise: 4500,
    estimatedDaysLabel: '2–4 days',
    codAvailable: true,
    coldChainSupported: true,
  },
  '12': {
    serviceable: true,
    zoneName: 'Haryana (Karnal–Gurugram Zone)',
    baseShippingPaise: 4500,
    estimatedDaysLabel: '2–4 days',
    codAvailable: true,
    coldChainSupported: true,
  },
  '40': {
    serviceable: true,
    zoneName: 'Maharashtra (Mumbai Corridor)',
    baseShippingPaise: 4900,
    estimatedDaysLabel: '2–4 days',
    codAvailable: true,
    coldChainSupported: true,
  },
  '41': {
    serviceable: true,
    zoneName: 'Maharashtra (Pune–Nashik Belt)',
    baseShippingPaise: 4900,
    estimatedDaysLabel: '2–4 days',
    codAvailable: true,
    coldChainSupported: true,
  },
  '56': {
    serviceable: true,
    zoneName: 'Karnataka (Bengaluru Metro)',
    baseShippingPaise: 4900,
    estimatedDaysLabel: '2–4 days',
    codAvailable: true,
    coldChainSupported: true,
  },
  '70': {
    serviceable: true,
    zoneName: 'West Bengal (Kolkata Zone)',
    baseShippingPaise: 4900,
    estimatedDaysLabel: '2–4 days',
    codAvailable: true,
    coldChainSupported: false,
  },
  '50': {
    serviceable: true,
    zoneName: 'Telangana / AP Zone',
    baseShippingPaise: 4900,
    estimatedDaysLabel: '2–5 days',
    codAvailable: true,
    coldChainSupported: true,
  },
  '60': {
    serviceable: true,
    zoneName: 'Tamil Nadu (Chennai Zone)',
    baseShippingPaise: 4900,
    estimatedDaysLabel: '2–5 days',
    codAvailable: true,
    coldChainSupported: true,
  },
  '38': {
    serviceable: true,
    zoneName: 'Gujarat (Ahmedabad–Anand Belt)',
    baseShippingPaise: 4900,
    estimatedDaysLabel: '2–5 days',
    codAvailable: true,
    coldChainSupported: false,
  },
  '22': {
    serviceable: true,
    zoneName: 'Uttar Pradesh (Lucknow–Barabanki Zone)',
    baseShippingPaise: 4500,
    estimatedDaysLabel: '2–4 days',
    codAvailable: true,
    coldChainSupported: false,
  },
};

export function checkPincodeServiceability(pincode: string): DeliveryZoneInfo {
  const clean = pincode.trim();
  if (!/^[1-9][0-9]{5}$/.test(clean)) {
    return {
      serviceable: false,
      zoneName: 'Enter a valid 6-digit Indian PIN code',
      baseShippingPaise: 0,
      estimatedDaysLabel: '—',
      codAvailable: false,
      coldChainSupported: false,
    };
  }
  const prefix = clean.slice(0, 2);
  if (SERVICEABLE_PREFIXES[prefix]) {
    return SERVICEABLE_PREFIXES[prefix];
  }
  return {
    serviceable: false,
    zoneName: 'Currently outside configured MVP delivery zones',
    baseShippingPaise: 0,
    estimatedDaysLabel: 'Unavailable',
    codAvailable: false,
    coldChainSupported: false,
  };
}

export function calculateCartTotals(
  items: CartItem[],
  couponCode?: string,
  baseShippingPaise = 4900,
): CartTotals {
  let subtotalPaise = 0;
  let taxPaise = 0;

  for (const item of items) {
    const line = item.product.pricePaise * item.quantity;
    subtotalPaise += line;
    taxPaise += Math.round((line * item.product.gstRateBps) / 10000);
  }

  let discountPaise = 0;
  const code = (couponCode ?? '').trim().toUpperCase();
  if (code === 'KISAN50' && subtotalPaise >= 50000) {
    discountPaise = 5000;
  } else if (code === 'FRESH10' && subtotalPaise >= 100000) {
    discountPaise = Math.min(15000, Math.round(subtotalPaise * 0.1));
  }

  const shippingPaise = items.length === 0 || subtotalPaise >= 99900 ? 0 : baseShippingPaise;
  const totalPaise = Math.max(0, subtotalPaise - discountPaise + taxPaise + shippingPaise);

  return { subtotalPaise, discountPaise, taxPaise, shippingPaise, totalPaise };
}

export function calculateCommissionPaise(
  grossPaise: number,
  vertical: MarketplaceVertical,
  customBps?: Record<string, number>,
): { rateBps: number; commissionPaise: number; netPaise: number } {
  const defaultRates: Record<MarketplaceVertical, number> = {
    produce: 300,
    essentials: 500,
    machinery: 200,
  };
  const rateBps = customBps?.[vertical] ?? defaultRates[vertical];
  const commissionPaise = Math.round((grossPaise * rateBps) / 10000);
  return {
    rateBps,
    commissionPaise,
    netPaise: grossPaise - commissionPaise,
  };
}

export function hasRentalOverlap(
  existingBookings: { machineryId: string; startDate: string; endDate: string; status: string }[],
  machineryId: string,
  startDate: string,
  endDate: string,
): boolean {
  const reqStart = new Date(startDate).getTime();
  const reqEnd = new Date(endDate).getTime();
  if (Number.isNaN(reqStart) || Number.isNaN(reqEnd) || reqEnd < reqStart) return true;

  return existingBookings.some((b) => {
    if (b.machineryId !== machineryId || b.status === 'cancelled') return false;
    const bStart = new Date(b.startDate).getTime();
    const bEnd = new Date(b.endDate).getTime();
    return reqStart <= bEnd && reqEnd >= bStart;
  });
}

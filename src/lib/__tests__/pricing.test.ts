import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateCartTotals,
  calculateCommissionPaise,
  checkPincodeServiceability,
  hasRentalOverlap,
} from '../pricing.ts';
import type { CartItem, Product } from '../../types/domain.ts';

const baseProduct: Product = {
  id: '00000000-0000-0000-0000-000000000001',
  sellerKey: 'farmer-ramesh-odisha',
  sellerName: 'Ramesh Swain Farm',
  sellerRole: 'farmer',
  sellerVerified: true,
  vertical: 'produce',
  categorySlug: 'fresh-vegetables',
  categoryName: 'Fresh Vegetables',
  slug: 'desi-tomatoes',
  title: 'Desi Tomatoes',
  description: 'Freshly harvested farm tomatoes',
  pricePaise: 4000,
  mrpPaise: 5000,
  gstRateBps: 0,
  unit: 'kg',
  availableQty: 100,
  minOrderQty: 1,
  harvestDate: '2026-12-10',
  shelfLifeDays: 6,
  storageInstructions: null,
  originState: 'Odisha',
  originDistrict: 'Cuttack',
  isOrganic: false,
  isRegulated: false,
  regulatoryLicenseRef: null,
  isApproved: true,
  isActive: true,
  isDemo: true,
  ratingAvg: 4.8,
  ratingCount: 12,
  imageUrl: '/src/assets/images/produce_fresh_vegetables_1796899541611.jpg',
};

test('checkPincodeServiceability validates 6-digit Indian PIN codes and zones', () => {
  const odisha = checkPincodeServiceability('751001');
  assert.equal(odisha.serviceable, true);
  assert.equal(odisha.baseShippingPaise, 3900);

  const invalid = checkPincodeServiceability('012345');
  assert.equal(invalid.serviceable, false);
});

test('calculateCartTotals applies coupons, GST, and free shipping threshold accurately', () => {
  const items: CartItem[] = [{ product: baseProduct, quantity: 15 }]; // 600 INR
  const withCoupon = calculateCartTotals(items, 'KISAN50', 3900);
  assert.equal(withCoupon.subtotalPaise, 60000);
  assert.equal(withCoupon.discountPaise, 5000);
  assert.equal(withCoupon.shippingPaise, 3900);
  assert.equal(withCoupon.totalPaise, 58900);

  const freeShippingItems: CartItem[] = [{ product: baseProduct, quantity: 25 }]; // 1000 INR
  const freeShip = calculateCartTotals(freeShippingItems, 'FRESH10', 3900);
  assert.equal(freeShip.shippingPaise, 0);
  assert.equal(freeShip.discountPaise, 10000);
  assert.equal(freeShip.totalPaise, 90000);
});

test('calculateCommissionPaise splits gross amount according to vertical rate bps', () => {
  const comm = calculateCommissionPaise(100000, 'produce');
  assert.equal(comm.rateBps, 300);
  assert.equal(comm.commissionPaise, 3000);
  assert.equal(comm.netPaise, 97000);
});

test('hasRentalOverlap rejects overlapping dates and ignores cancelled bookings', () => {
  const existing = [
    { machineryId: 'm1', startDate: '2026-12-20', endDate: '2026-12-22', status: 'confirmed' },
    { machineryId: 'm1', startDate: '2026-12-25', endDate: '2026-12-26', status: 'cancelled' },
  ];
  assert.equal(hasRentalOverlap(existing, 'm1', '2026-12-21', '2026-12-23'), true);
  assert.equal(hasRentalOverlap(existing, 'm1', '2026-12-23', '2026-12-24'), false);
  assert.equal(hasRentalOverlap(existing, 'm1', '2026-12-25', '2026-12-26'), false);
});

import { describe, expect, it } from 'vitest';
import catalogJson from '../data/catalog.json';
import type { CatalogData } from '../types/catalog';
import {
  buildReviewItems,
  computeTotals,
  countSelectedProductsInStep,
  createInitialQuantities,
  createInitialSelectedVariants,
  getActiveVariant,
  getItemKey,
  getProductTotalQty,
  isItemLocked,
  syncLockedRequiredItems,
  updateQuantity,
} from './bundleState';

const catalog = catalogJson as CatalogData;

describe('bundleState', () => {
  it('initializes with Figma seeded quantities and first variants active', () => {
    const quantities = createInitialQuantities(catalog);
    const selectedVariants = createInitialSelectedVariants(catalog);

    expect(quantities['wyze-cam-v4:white']).toBe(1);
    expect(quantities['wyze-cam-v4:grey']).toBe(0);
    expect(quantities['wyze-cam-v4:black']).toBe(0);
    expect(quantities['wyze-cam-pan-v3:white']).toBe(2);
    expect(quantities['cam-unlimited']).toBe(1);
    expect(quantities['wyze-sense-motion-sensor']).toBe(2);
    expect(quantities['wyze-sense-hub']).toBe(1);
    expect(quantities['wyze-microsd-256gb']).toBe(2);
    expect(countSelectedProductsInStep(catalog.steps[0], quantities)).toBe(2);
    expect(countSelectedProductsInStep(catalog.steps[2], quantities)).toBe(2);
    expect(selectedVariants['wyze-cam-v4']).toBe('white');
    expect(selectedVariants['wyze-duo-cam-doorbell']).toBeUndefined();
  });

  it('tracks variants independently and falls back to first variant for unknown IDs', () => {
    const camV4 = catalog.steps[0].products.find((p) => p.id === 'wyze-cam-v4')!;
    let quantities = createInitialQuantities(catalog);

    // Increment White from 1 to 2, keep Black at 0
    quantities = updateQuantity(quantities, getItemKey('wyze-cam-v4', 'white'), 1);
    expect(quantities['wyze-cam-v4:white']).toBe(2);
    expect(quantities['wyze-cam-v4:black']).toBe(0);

    // Switching active chip to black reads 0 while white stays 2 in review items
    const blackVariant = getActiveVariant(camV4, 'black');
    expect(blackVariant?.id).toBe('black');
    expect(quantities[getItemKey('wyze-cam-v4', blackVariant?.id)]).toBe(0);

    const review = buildReviewItems(catalog, quantities);
    const camV4Lines = review.Cameras.filter((item) => item.key.startsWith('wyze-cam-v4:'));
    expect(camV4Lines).toHaveLength(1);
    expect(camV4Lines[0].title).toBe('Wyze Cam v4 — White');
    expect(camV4Lines[0].qty).toBe(2);

    // Adding Black keeps both variants in review and counts as 1 distinct product in step (total 2 in Step 1)
    quantities = updateQuantity(quantities, getItemKey('wyze-cam-v4', 'black'), 1);
    expect(getProductTotalQty(camV4, quantities)).toBe(3);
    expect(countSelectedProductsInStep(catalog.steps[0], quantities)).toBe(2);

    // Unknown variant ID falls back to first variant
    const fallbackVariant = getActiveVariant(camV4, 'nonexistent');
    expect(fallbackVariant?.id).toBe('white');
  });

  it('prevents decrementing below 0 and removes 0-qty items from review panel', () => {
    let quantities = createInitialQuantities(catalog);
    const key = getItemKey('wyze-cam-v4', 'white');

    quantities = updateQuantity(quantities, key, -1);
    expect(quantities[key]).toBe(0);

    // Further decrement clamps at 0
    quantities = updateQuantity(quantities, key, -1);
    expect(quantities[key]).toBe(0);

    const review = buildReviewItems(catalog, quantities);
    expect(review.Cameras.some((item) => item.key === key)).toBe(false);
    expect(countSelectedProductsInStep(catalog.steps[0], quantities)).toBe(1);
  });

  it('keeps locked required item active while Step 1 has items and removes it when Step 1 is empty', () => {
    let quantities = createInitialQuantities(catalog);
    expect(quantities['wyze-sense-hub']).toBe(1);
    expect(isItemLocked(catalog, 'wyze-sense-hub')).toBe(true);
    expect(isItemLocked(catalog, 'wyze-cam-v4:white')).toBe(false);

    const afterInc = updateQuantity(
      quantities,
      'wyze-sense-hub',
      1,
      isItemLocked(catalog, 'wyze-sense-hub'),
    );
    const afterDec = updateQuantity(
      quantities,
      'wyze-sense-hub',
      -1,
      isItemLocked(catalog, 'wyze-sense-hub'),
    );
    expect(afterInc['wyze-sense-hub']).toBe(1);
    expect(afterDec['wyze-sense-hub']).toBe(1);

    // Removing all Step 1 items removes Wyze Sense Hub (Required)
    quantities = updateQuantity(quantities, getItemKey('wyze-cam-v4', 'white'), -1);
    quantities = syncLockedRequiredItems(
      catalog,
      updateQuantity(quantities, getItemKey('wyze-cam-pan-v3', 'white'), -2),
    );
    expect(quantities['wyze-sense-hub']).toBe(0);
  });

  it('recalculates totals, savings, and monthly financing accurately', () => {
    let quantities = createInitialQuantities(catalog);
    const initialTotals = computeTotals(catalog, quantities);
    expect(initialTotals.activeTotal).toBeCloseTo(187.89, 2);
    expect(initialTotals.compareAtTotal).toBeCloseTo(238.81, 2);
    expect(initialTotals.savings).toBeCloseTo(50.92, 2);

    // Increment Wyze Cam v4 White (+1 @ $27.98, compareAt $35.98 -> +$8.00 savings)
    quantities = syncLockedRequiredItems(
      catalog,
      updateQuantity(quantities, getItemKey('wyze-cam-v4', 'white'), 1),
    );
    const updatedTotals = computeTotals(catalog, quantities);

    expect(updatedTotals.activeTotal).toBeCloseTo(initialTotals.activeTotal + 27.98, 2);
    expect(updatedTotals.compareAtTotal).toBeCloseTo(initialTotals.compareAtTotal + 35.98, 2);
    expect(updatedTotals.savings).toBeCloseTo(initialTotals.savings + 8.0, 2);
    expect(updatedTotals.monthlyFinancing).toBeCloseTo(
      updatedTotals.activeTotal / catalog.financingMonthlyDivisor,
      4,
    );

    // Non-discounted item only -> savings = 0
    const noDiscountQuantities: Record<string, number> = { 'wyze-duo-cam-doorbell': 1 };
    const noSavingsTotals = computeTotals(catalog, noDiscountQuantities);
    expect(noSavingsTotals.savings).toBe(0);
    expect(noSavingsTotals.activeTotal).toBeCloseTo(noSavingsTotals.compareAtTotal, 2);
  });
});

import type {
  CatalogData,
  Product,
  ProductVariant,
  ReviewCategory,
  StepConfig,
} from '../types/catalog';

export interface ReviewLineItem {
  key: string;
  title: string;
  image: string;
  qty: number;
  unitPrice: number;
  unitCompareAt?: number;
  priceUnit?: string;
  locked?: boolean;
  isPlan?: boolean;
}

export interface BundleTotals {
  activeTotal: number;
  compareAtTotal: number;
  savings: number;
  monthlyFinancing: number;
}

export function getItemKey(productId: string, variantId?: string): string {
  return variantId ? `${productId}:${variantId}` : productId;
}

export function createInitialQuantities(catalog: CatalogData): Record<string, number> {
  const quantities: Record<string, number> = {};

  for (const step of catalog.steps) {
    for (const product of step.products) {
      if (product.variants && product.variants.length > 0) {
        for (const variant of product.variants) {
          quantities[getItemKey(product.id, variant.id)] = variant.initialQty;
        }
      } else {
        quantities[getItemKey(product.id)] = product.initialQty ?? 0;
      }
    }
  }

  return syncLockedRequiredItems(catalog, quantities);
}

export function syncLockedRequiredItems(
  catalog: CatalogData,
  quantities: Record<string, number>,
): Record<string, number> {
  const firstStep = catalog.steps[0];
  const hasFirstStepItem = firstStep ? countSelectedProductsInStep(firstStep, quantities) > 0 : false;
  const requiredQty = hasFirstStepItem ? 1 : 0;

  let updated: Record<string, number> | null = null;
  for (const step of catalog.steps) {
    for (const product of step.products) {
      if (product.locked) {
        const key = getItemKey(product.id);
        if ((quantities[key] ?? 0) !== requiredQty) {
          updated ??= { ...quantities };
          updated[key] = requiredQty;
        }
      }
    }
  }

  return updated ?? quantities;
}

export function createInitialSelectedVariants(catalog: CatalogData): Record<string, string> {
  const selectedVariants: Record<string, string> = {};

  for (const step of catalog.steps) {
    for (const product of step.products) {
      if (product.variants && product.variants.length > 0) {
        selectedVariants[product.id] = product.variants[0].id;
      }
    }
  }

  return selectedVariants;
}

export function getActiveVariant(
  product: Product,
  selectedVariantId?: string,
): ProductVariant | undefined {
  if (!product.variants || product.variants.length === 0) {
    return undefined;
  }
  return product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
}

export function isItemLocked(catalog: CatalogData, key: string): boolean {
  for (const step of catalog.steps) {
    for (const product of step.products) {
      if (product.id === key || key.startsWith(`${product.id}:`)) {
        return Boolean(product.locked);
      }
    }
  }
  return false;
}

export function updateQuantity(
  quantities: Record<string, number>,
  key: string,
  delta: number,
  locked = false,
): Record<string, number> {
  if (locked) {
    return quantities;
  }

  const current = quantities[key] ?? 0;
  const next = Math.max(0, current + delta);
  if (next === current) {
    return quantities;
  }

  return {
    ...quantities,
    [key]: next,
  };
}

export function getProductTotalQty(
  product: Product,
  quantities: Record<string, number>,
): number {
  if (product.variants && product.variants.length > 0) {
    return product.variants.reduce(
      (sum, variant) => sum + (quantities[getItemKey(product.id, variant.id)] ?? 0),
      0,
    );
  }
  return quantities[getItemKey(product.id)] ?? 0;
}

export function countSelectedProductsInStep(
  step: StepConfig,
  quantities: Record<string, number>,
): number {
  return step.products.filter((product) => getProductTotalQty(product, quantities) > 0).length;
}

export function buildReviewItems(
  catalog: CatalogData,
  quantities: Record<string, number>,
): Record<ReviewCategory, ReviewLineItem[]> {
  const grouped: Record<ReviewCategory, ReviewLineItem[]> = {
    Cameras: [],
    Sensors: [],
    Accessories: [],
    Plan: [],
  };

  for (const step of catalog.steps) {
    for (const product of step.products) {
      if (product.variants && product.variants.length > 0) {
        for (const variant of product.variants) {
          const key = getItemKey(product.id, variant.id);
          const qty = quantities[key] ?? 0;
          if (qty > 0) {
            grouped[step.reviewCategory].push({
              key,
              title: `${product.title} — ${variant.label}`,
              image: variant.image || product.image,
              qty,
              unitPrice: product.price,
              unitCompareAt: product.compareAtPrice,
              priceUnit: product.priceUnit,
              locked: product.locked,
              isPlan: product.isPlan,
            });
          }
        }
      } else {
        const key = getItemKey(product.id);
        const qty = quantities[key] ?? 0;
        if (qty > 0) {
          grouped[step.reviewCategory].push({
            key,
            title: product.title,
            image: product.image,
            qty,
            unitPrice: product.price,
            unitCompareAt: product.compareAtPrice,
            priceUnit: product.priceUnit,
            locked: product.locked,
            isPlan: product.isPlan,
          });
        }
      }
    }
  }

  return grouped;
}

export function computeTotals(
  catalog: CatalogData,
  quantities: Record<string, number>,
): BundleTotals {
  const grouped = buildReviewItems(catalog, quantities);
  const allItems = Object.values(grouped).flat();

  const activeTotal = allItems.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const compareAtTotal = allItems.reduce((sum, item) => {
    const compareUnit = item.unitCompareAt ?? item.unitPrice;
    return sum + compareUnit * item.qty;
  }, 0);
  const savings = Math.max(0, compareAtTotal - activeTotal);
  const divisor = catalog.financingMonthlyDivisor > 0 ? catalog.financingMonthlyDivisor : 1;
  const monthlyFinancing = activeTotal / divisor;

  return {
    activeTotal,
    compareAtTotal,
    savings,
    monthlyFinancing,
  };
}

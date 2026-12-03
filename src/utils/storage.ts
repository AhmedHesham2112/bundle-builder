import type { CatalogData } from '../types/catalog';
import {
  createInitialQuantities,
  createInitialSelectedVariants,
  getItemKey,
  syncLockedRequiredItems,
} from './bundleState';

export const BUNDLE_STORAGE_KEY = 'wyze-bundle-builder:v1';

export interface PersistedBundleState {
  quantities: Record<string, number>;
  selectedVariants: Record<string, string>;
  openStepId: string;
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) {
    return storage;
  }
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function getDefaultBundleState(catalog: CatalogData): PersistedBundleState {
  return {
    quantities: createInitialQuantities(catalog),
    selectedVariants: createInitialSelectedVariants(catalog),
    openStepId: catalog.steps[0]?.id ?? 'cameras',
  };
}

function sanitizeBundleState(
  catalog: CatalogData,
  raw: unknown,
): PersistedBundleState {
  const defaults = getDefaultBundleState(catalog);

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }

  const record = raw as Record<string, unknown>;

  // Sanitize quantities: only allow valid catalog keys with finite non-negative integer quantities
  const quantities: Record<string, number> = { ...defaults.quantities };
  if (record.quantities && typeof record.quantities === 'object' && !Array.isArray(record.quantities)) {
    const rawQuantities = record.quantities as Record<string, unknown>;
    for (const step of catalog.steps) {
      for (const product of step.products) {
        if (product.variants && product.variants.length > 0) {
          for (const variant of product.variants) {
            const key = getItemKey(product.id, variant.id);
            const val = rawQuantities[key];
            if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
              quantities[key] = Math.floor(val);
            }
          }
        } else {
          const key = getItemKey(product.id);
          const val = rawQuantities[key];
          if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
            quantities[key] = Math.floor(val);
          }
        }
      }
    }
  }

  // Sanitize selectedVariants: only allow valid product IDs and valid variant IDs for that product
  const selectedVariants: Record<string, string> = { ...defaults.selectedVariants };
  if (
    record.selectedVariants &&
    typeof record.selectedVariants === 'object' &&
    !Array.isArray(record.selectedVariants)
  ) {
    const rawVariants = record.selectedVariants as Record<string, unknown>;
    for (const step of catalog.steps) {
      for (const product of step.products) {
        if (product.variants && product.variants.length > 0) {
          const candidate = rawVariants[product.id];
          if (
            typeof candidate === 'string' &&
            product.variants.some((v) => v.id === candidate)
          ) {
            selectedVariants[product.id] = candidate;
          }
        }
      }
    }
  }

  // Sanitize openStepId: allow valid step id or empty string (all collapsed)
  let openStepId = defaults.openStepId;
  if (typeof record.openStepId === 'string') {
    if (
      record.openStepId === '' ||
      catalog.steps.some((step) => step.id === record.openStepId)
    ) {
      openStepId = record.openStepId;
    }
  }

  return {
    quantities: syncLockedRequiredItems(catalog, quantities),
    selectedVariants,
    openStepId,
  };
}

export function saveBundleState(
  catalog: CatalogData,
  state: PersistedBundleState,
  storage?: StorageLike | null,
): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }

  try {
    const normalized = sanitizeBundleState(catalog, state);
    target.setItem(BUNDLE_STORAGE_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

export function loadBundleState(
  catalog: CatalogData,
  storage?: StorageLike | null,
): PersistedBundleState {
  const target = resolveStorage(storage);
  if (!target) {
    return getDefaultBundleState(catalog);
  }

  try {
    const serialized = target.getItem(BUNDLE_STORAGE_KEY);
    if (!serialized) {
      return getDefaultBundleState(catalog);
    }
    const parsed: unknown = JSON.parse(serialized);
    return sanitizeBundleState(catalog, parsed);
  } catch {
    return getDefaultBundleState(catalog);
  }
}

export function clearBundleState(storage?: StorageLike | null): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }

  try {
    target.removeItem(BUNDLE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

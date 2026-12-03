import { describe, expect, it } from 'vitest';
import catalogJson from '../data/catalog.json';
import type { CatalogData } from '../types/catalog';
import {
  createInitialQuantities,
  createInitialSelectedVariants,
  getItemKey,
  syncLockedRequiredItems,
  updateQuantity,
} from './bundleState';
import {
  BUNDLE_STORAGE_KEY,
  clearBundleState,
  loadBundleState,
  saveBundleState,
  type StorageLike,
} from './storage';

const catalog = catalogJson as CatalogData;

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('storage', () => {
  it('saves and restores customized quantities, selected variants, and open step', () => {
    const storage = createMemoryStorage();
    let quantities = createInitialQuantities(catalog);
    quantities = syncLockedRequiredItems(
      catalog,
      updateQuantity(quantities, getItemKey('wyze-cam-v4', 'black'), 2),
    );
    quantities = updateQuantity(quantities, getItemKey('wyze-sense-motion-sensor'), 3);

    const selectedVariants = {
      ...createInitialSelectedVariants(catalog),
      'wyze-cam-v4': 'black',
    };

    const saved = saveBundleState(
      catalog,
      {
        quantities,
        selectedVariants,
        openStepId: 'sensors',
      },
      storage,
    );

    expect(saved).toBe(true);

    const restored = loadBundleState(catalog, storage);
    expect(restored.quantities['wyze-cam-v4:black']).toBe(2);
    expect(restored.quantities['wyze-sense-motion-sensor']).toBe(5);
    expect(restored.quantities['wyze-sense-hub']).toBe(1);
    expect(restored.selectedVariants['wyze-cam-v4']).toBe('black');
    expect(restored.openStepId).toBe('sensors');
  });

  it('falls back to initial defaults when storage is empty or contains corrupt JSON', () => {
    const emptyStorage = createMemoryStorage();
    const fromEmpty = loadBundleState(catalog, emptyStorage);
    expect(fromEmpty.quantities).toEqual(createInitialQuantities(catalog));
    expect(fromEmpty.selectedVariants).toEqual(createInitialSelectedVariants(catalog));
    expect(fromEmpty.openStepId).toBe(catalog.steps[0].id);

    const corruptStorage = createMemoryStorage({
      [BUNDLE_STORAGE_KEY]: '{not-valid-json',
    });
    const fromCorrupt = loadBundleState(catalog, corruptStorage);
    expect(fromCorrupt.quantities).toEqual(createInitialQuantities(catalog));
    expect(fromCorrupt.selectedVariants).toEqual(createInitialSelectedVariants(catalog));
    expect(fromCorrupt.openStepId).toBe(catalog.steps[0].id);
  });

  it('sanitizes unknown keys, negative/non-finite quantities, invalid variants, and re-syncs locked hub', () => {
    const dirtyPayload = {
      quantities: {
        'wyze-cam-v4:white': 2.7,
        'wyze-cam-v4:black': -3,
        'wyze-cam-pan-v3:white': 'NaN',
        'wyze-sense-hub': 99,
        'unknown-product': 5,
      },
      selectedVariants: {
        'wyze-cam-v4': 'nonexistent-color',
        'wyze-cam-pan-v3': 'black',
        'unknown-product': 'white',
      },
      openStepId: 'nonexistent-step',
    };

    const storage = createMemoryStorage({
      [BUNDLE_STORAGE_KEY]: JSON.stringify(dirtyPayload),
    });

    const restored = loadBundleState(catalog, storage);
    expect(restored.quantities['wyze-cam-v4:white']).toBe(2);
    expect(restored.quantities['wyze-cam-v4:black']).toBe(0);
    expect(restored.quantities['wyze-cam-pan-v3:white']).toBe(2);
    expect(restored.quantities['wyze-sense-hub']).toBe(1);
    expect(restored.quantities['unknown-product']).toBeUndefined();

    expect(restored.selectedVariants['wyze-cam-v4']).toBe('white');
    expect(restored.selectedVariants['wyze-cam-pan-v3']).toBe('black');
    expect(restored.selectedVariants['unknown-product']).toBeUndefined();

    expect(restored.openStepId).toBe(catalog.steps[0].id);
  });

  it('clears saved state and handles storage errors gracefully without throwing', () => {
    const storage = createMemoryStorage();
    saveBundleState(
      catalog,
      {
        quantities: createInitialQuantities(catalog),
        selectedVariants: createInitialSelectedVariants(catalog),
        openStepId: 'plan',
      },
      storage,
    );

    expect(clearBundleState(storage)).toBe(true);
    expect(storage.getItem(BUNDLE_STORAGE_KEY)).toBeNull();

    const failingStorage: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };

    expect(
      saveBundleState(
        catalog,
        {
          quantities: createInitialQuantities(catalog),
          selectedVariants: createInitialSelectedVariants(catalog),
          openStepId: 'cameras',
        },
        failingStorage,
      ),
    ).toBe(false);
    expect(loadBundleState(catalog, failingStorage).quantities).toEqual(
      createInitialQuantities(catalog),
    );
    expect(clearBundleState(failingStorage)).toBe(false);
    expect(loadBundleState(catalog, null).openStepId).toBe(catalog.steps[0].id);
  });
});

# Wyze Security Bundle Builder

A responsive, purely client-side React + TypeScript + Vite prototype of the 4-step Wyze Security Bundle Builder with a live **"Your security system"** review panel, `localStorage` persistence, and accessible order/product detail modals.

## Getting Started (Clean Clone)

### Prerequisites

- Node.js 18+ and npm

### Install & Run

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run Vitest unit tests (`src/utils/bundleState.test.ts`, `src/utils/storage.test.ts`) |
| `npm run build` | Type-check (`tsc -b`) and build production assets to `dist/` |
| `npm run preview` | Preview the production build locally |

## Architecture

- **Data-Driven UI (`src/data/catalog.json`, `src/types/catalog.ts`)**: All 4 accordion steps, products, color variants, shipping, financing divisor, and satisfaction guarantee content are rendered dynamically from `catalog.json`.
- **Single Source of Truth (`src/utils/bundleState.ts`)**: Pure state helpers manage item keys (`productId` or `productId:variantId`), per-variant quantities, distinct-product step counters (`N selected`), review-panel grouping (`Cameras`, `Sensors`, `Accessories`, `Plan`), totals/savings/financing calculations, and locked required-item synchronization.
- **Client-Side Persistence (`src/utils/storage.ts`)**: `saveBundleState`, `loadBundleState`, and `clearBundleState` persist `quantities`, `selectedVariants`, and `openStepId` under the versioned `localStorage` key `wyze-bundle-builder:v1`. Restored payloads are validated and sanitized against `catalog.json`, falling back to defaults when empty or malformed, and re-applying `syncLockedRequiredItems`.
- **Responsive Layout (`src/App.tsx`, `src/index.css`)**: Tailwind CSS v4 with custom Wyze design tokens supporting desktop (`1440px` 2-column), tablet (`768px–1199px` 5-column cards + 2-column review), and mobile (`390px` stacked) viewports.
- **Accessible Modals (`src/components/Modal.tsx`, `CheckoutModal.tsx`, `LearnMoreModal.tsx`)**: Dialogs (`role="dialog"`, `aria-modal="true"`) support `Escape` key, backdrop click, and close button dismissal without altering bundle state. `"Checkout"` renders a client-side demo order summary (no real payment or network calls).

## `catalog.json` Schema

Top-level object (`CatalogData` in `src/types/catalog.ts`):

- `steps` (`StepConfig[]`): Ordered accordion steps (`id`, `stepNumber`, `title`, `icon`, `reviewCategory`, optional `nextLabel`, `products[]`).
  - `products` (`Product[]`): `id`, `title`, `description`, `image`, `price`, optional `badge`, `compareAtPrice`, `priceUnit`, `locked`, `isPlan`, `initialQty`, and optional `variants[]` (`id`, `label`, `image`, `initialQty`).
- `shipping` (`ShippingConfig`): `title`, `icon`, `compareAtPrice`, `price`.
- `reviewCategoriesOrder` (`ReviewCategory[]`): Display order of categories in the review panel (`["Cameras", "Sensors", "Accessories", "Plan"]`).
- `financingMonthlyDivisor` (`number`): Divisor used to compute `"as low as $X/mo"` from the active total.
- `satisfactionBadge`: `image`, `heading`, and `body` for the guarantee callout.

## Design & Pricing Notes

- **`Wyze Cam Pan v3` Pricing**: The Figma reference showed a price discrepancy between the product card and the review panel for `Wyze Cam Pan v3`. This prototype uses consistent unit pricing in `catalog.json` (`$23.99`, compare-at `$28.99`) across both the card and the review panel.
- **Seeded Initial State & Conditional Required Hub**: The bundle loads pre-populated with the Figma seeded configuration (`Wyze Cam v4 — White ×1`, `Wyze Cam Pan v3 — White ×2`, `Cam Unlimited ×1`, `Wyze Sense Motion Sensor ×2`, `Wyze Sense Hub (Required) ×1`, `Wyze MicroSD Card (256GB) ×2`, `Fast Shipping`). `Wyze Sense Hub (Required)` (`locked: true`) stays at quantity `1` whenever at least one Step 1 camera is selected and returns to `0` if all Step 1 cameras are removed.

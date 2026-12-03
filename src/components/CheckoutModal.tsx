import { useState } from 'react';
import type { CatalogData } from '../types/catalog';
import { buildReviewItems, computeTotals } from '../utils/bundleState';
import { Modal } from './Modal';

interface CheckoutModalProps {
  catalog: CatalogData;
  quantities: Record<string, number>;
  onClose: () => void;
}

function formatPrice(amount: number, unit?: string): string {
  if (amount === 0) return 'FREE';
  return `$${amount.toFixed(2)}${unit ?? ''}`;
}

export function CheckoutModal({ catalog, quantities, onClose }: CheckoutModalProps) {
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const grouped = buildReviewItems(catalog, quantities);
  const { activeTotal, compareAtTotal, savings, monthlyFinancing } = computeTotals(
    catalog,
    quantities,
  );

  const activeCategories = catalog.reviewCategoriesOrder
    .map((category) => ({
      category,
      items: grouped[category] ?? [],
    }))
    .filter((entry) => entry.items.length > 0);

  const isEmpty = activeCategories.length === 0;

  return (
    <Modal titleId="checkout-modal-title" onClose={onClose}>
      <div className="flex flex-col gap-[16px] pr-[24px]">
        <div>
          <span className="block text-[11px] font-medium uppercase tracking-[1.4px] text-wyze-muted-dark">
            Order Summary
          </span>
          <h2
            id="checkout-modal-title"
            className="text-[22px] font-semibold text-wyze-charcoal leading-tight mt-[4px]"
          >
            {orderConfirmed ? 'Demo Order Confirmed' : 'Review Your Bundle'}
          </h2>
        </div>

        {orderConfirmed ? (
          <div className="rounded-[8px] bg-wyze-surface p-[16px] flex flex-col gap-[8px]">
            <p className="text-[15px] font-semibold text-wyze-obsidian">
              Your Wyze security bundle summary is ready!
            </p>
            <p className="text-[13px] text-wyze-charcoal/80 leading-[1.4]">
              This is a client-side prototype—no real payment was processed and your bundle
              configuration remains intact.
            </p>
          </div>
        ) : isEmpty ? (
          <div className="rounded-[8px] bg-wyze-surface p-[16px] flex flex-col gap-[8px]">
            <p className="text-[15px] font-semibold text-wyze-obsidian">
              Your security bundle is empty
            </p>
            <p className="text-[13px] text-wyze-charcoal/80 leading-[1.4]">
              Add at least one camera, plan, sensor, or accessory from the steps to review your
              order summary.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-[12px]">
            {activeCategories.map(({ category, items }) => (
              <div key={category} className="border-t border-wyze-gray-400 pt-[10px]">
                <span className="block text-[11px] uppercase tracking-[0.4px] text-wyze-gray-600 mb-[6px]">
                  {category}
                </span>
                <ul className="flex flex-col gap-[8px] list-none p-0 m-0">
                  {items.map((item) => (
                    <li
                      key={item.key}
                      className="flex items-center justify-between gap-[12px] text-[14px]"
                    >
                      <span className="text-wyze-obsidian font-medium">
                        {item.title}{' '}
                        <span className="text-wyze-gray-600 font-normal">× {item.qty}</span>
                      </span>
                      <span className="text-wyze-purple font-semibold shrink-0">
                        {formatPrice(item.unitPrice * item.qty, item.priceUnit)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Shipping */}
            <div className="border-t border-wyze-gray-400 pt-[10px] flex items-center justify-between text-[14px]">
              <span className="text-wyze-obsidian font-medium">{catalog.shipping.title}</span>
              <span className="flex items-center gap-[8px]">
                <span className="text-wyze-gray-600 line-through">
                  ${catalog.shipping.compareAtPrice.toFixed(2)}
                </span>
                <span className="text-wyze-purple font-semibold">
                  {formatPrice(catalog.shipping.price)}
                </span>
              </span>
            </div>

            {/* Totals */}
            <div className="border-t border-wyze-gray-400 pt-[12px] flex flex-col gap-[6px]">
              <div className="flex items-baseline justify-between">
                <span className="text-[16px] font-semibold text-wyze-charcoal">Total</span>
                <div className="flex items-baseline gap-[8px]">
                  {compareAtTotal > activeTotal && (
                    <span className="text-[15px] text-wyze-gray-600 line-through">
                      ${compareAtTotal.toFixed(2)}
                    </span>
                  )}
                  <span className="text-[22px] font-bold text-wyze-purple">
                    ${activeTotal.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                {savings > 0 ? (
                  <span className="font-semibold text-wyze-teal">
                    You save ${savings.toFixed(2)}
                  </span>
                ) : (
                  <span />
                )}
                <span className="text-wyze-muted-dark">
                  as low as ${monthlyFinancing.toFixed(2)}/mo
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-[10px] pt-[4px]">
          <button
            type="button"
            onClick={onClose}
            className="px-[16px] py-[10px] rounded-[4px] border border-wyze-gray-400 bg-white text-wyze-charcoal text-[14px] font-semibold cursor-pointer hover:bg-wyze-gray-100"
          >
            {orderConfirmed || isEmpty ? 'Close' : 'Continue Editing'}
          </button>
          {!isEmpty && !orderConfirmed && (
            <button
              type="button"
              onClick={() => setOrderConfirmed(true)}
              className="px-[18px] py-[10px] rounded-[4px] bg-wyze-purple text-white text-[14px] font-bold cursor-pointer border-0 hover:opacity-95"
            >
              Confirm Demo Order
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}

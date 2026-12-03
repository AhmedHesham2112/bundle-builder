import type { CatalogData, ReviewCategory } from '../types/catalog';

interface ReviewPanelProps {
  catalog: CatalogData;
}

interface ReviewLineItem {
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

function formatLinePrice(amount: number, unit?: string): string {
  if (amount === 0) return 'FREE';
  return `$${amount.toFixed(2)}${unit ?? ''}`;
}

function buildReviewItems(catalog: CatalogData): Record<ReviewCategory, ReviewLineItem[]> {
  const grouped: Record<ReviewCategory, ReviewLineItem[]> = {
    Cameras: [],
    Sensors: [],
    Accessories: [],
    Plan: [],
  };

  for (const step of catalog.steps) {
    for (const product of step.products) {
      if (product.variants && product.variants.length > 0) {
        const totalVariantQty = product.variants.reduce((sum, v) => sum + v.initialQty, 0);
        if (totalVariantQty > 0) {
          grouped[step.reviewCategory].push({
            key: product.id,
            title: product.title,
            image: product.image,
            qty: totalVariantQty,
            unitPrice: product.price,
            unitCompareAt: product.compareAtPrice,
            priceUnit: product.priceUnit,
            locked: product.locked,
            isPlan: product.isPlan,
          });
        }
      } else {
        const qty = product.initialQty ?? 0;
        if (qty > 0) {
          grouped[step.reviewCategory].push({
            key: product.id,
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

export function ReviewPanel({ catalog }: ReviewPanelProps) {
  const grouped = buildReviewItems(catalog);

  const allItems = Object.values(grouped).flat();
  const activeTotal = allItems.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const compareAtTotal = allItems.reduce((sum, item) => {
    const compareUnit = item.unitCompareAt ?? item.unitPrice;
    return sum + compareUnit * item.qty;
  }, 0);
  const savings = Math.max(0, compareAtTotal - activeTotal);
  const monthlyFinancing = activeTotal / catalog.financingMonthlyDivisor;

  return (
    <aside
      aria-label="Your security system"
      className="bg-wyze-surface rounded-[10px] pt-[15px] pb-[28px] w-full xl:w-[399px] shrink-0"
    >
      {/* Review eyebrow (shown on mobile & desktop, subtle in tablet) */}
      <div className="px-[15px] pb-[5px] md:hidden xl:block">
        <span className="block text-[12px] font-medium uppercase tracking-[1.6px] text-wyze-muted-dark leading-none">
          Review
        </span>
      </div>

      <div className="px-[20px] pt-[15px] md:pt-[10px] xl:pt-[15px] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-[20px] md:gap-[32px] xl:gap-[12px]">
        {/* Left column on tablet: Header + Categorized line items + Shipping */}
        <div className="flex flex-col gap-[12px]">
          <div className="flex flex-col gap-[5px]">
            <h2 className="text-[22px] font-semibold text-wyze-charcoal leading-none tracking-[0.3px]">
              Your security system
            </h2>
            <p className="text-[14px] font-medium text-wyze-charcoal/75 leading-[1.3]">
              Review your personalized protection system designed to keep what matters most safe.
            </p>
          </div>

          <div className="flex flex-col gap-[10px]">
            {catalog.reviewCategoriesOrder.map((category) => {
              const items = grouped[category];
              if (!items || items.length === 0) return null;

              return (
                <div
                  key={category}
                  className="border-t border-wyze-gray-400 pt-[12px] flex flex-col gap-[8px]"
                >
                  <span className="text-[12px] font-normal uppercase tracking-[0.36px] text-wyze-gray-500 leading-[16px]">
                    {category}
                  </span>

                  <div className="flex flex-col gap-[12px]">
                    {items.map((item) => {
                      const lineActive = item.unitPrice * item.qty;
                      const lineCompare =
                        item.unitCompareAt !== undefined
                          ? item.unitCompareAt * item.qty
                          : undefined;

                      if (item.isPlan) {
                        const [firstWord, ...restWords] = item.title.split(' ');
                        return (
                          <div
                            key={item.key}
                            className="flex items-center justify-between gap-[12px]"
                          >
                            <div className="flex items-center gap-[6px]">
                              <img
                                src={item.image}
                                alt=""
                                className="w-[20px] h-[24px] shrink-0 object-contain"
                              />
                              <span className="text-[16px] font-bold leading-none text-black">
                                {firstWord}{' '}
                                <span className="text-wyze-purple">{restWords.join(' ')}</span>
                              </span>
                            </div>
                            <div className="flex flex-col items-end text-right text-[14px] leading-[16px]">
                              {lineCompare !== undefined && (
                                <span className="text-wyze-gray-600 line-through font-medium">
                                  {formatLinePrice(lineCompare, item.priceUnit)}
                                </span>
                              )}
                              <span className="text-wyze-purple font-semibold">
                                {formatLinePrice(lineActive, item.priceUnit)}
                              </span>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-[12px]"
                        >
                          <div className="flex items-center gap-[12px] min-w-0 flex-1">
                            <div className="w-[41px] h-[41px] rounded-[5px] bg-white shrink-0 flex items-center justify-center overflow-hidden">
                              <img
                                src={item.image}
                                alt={item.title}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <span className="text-[14px] font-medium text-wyze-obsidian leading-[16px] flex-1 min-w-0">
                              {item.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-[14px] shrink-0">
                            <div className="flex items-center justify-between w-[72px] py-[4px]">
                              <button
                                type="button"
                                aria-label={`Decrease ${item.title} quantity`}
                                disabled={item.locked}
                                className={[
                                  'w-[20px] h-[20px] rounded-[4px] flex items-center justify-center shrink-0',
                                  item.locked
                                    ? 'bg-wyze-gray-100 border border-wyze-gray-400'
                                    : 'bg-white',
                                ].join(' ')}
                              >
                                <img
                                  src={
                                    item.locked
                                      ? '/assets/icon-minus-disabled.svg'
                                      : '/assets/icon-minus.svg'
                                  }
                                  alt=""
                                  className="w-[8px] h-[8px]"
                                />
                              </button>
                              <span className="text-[14px] font-semibold text-wyze-obsidian leading-[16px] text-center min-w-[12px]">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase ${item.title} quantity`}
                                disabled={item.locked}
                                className={[
                                  'w-[20px] h-[20px] rounded-[4px] flex items-center justify-center shrink-0',
                                  item.locked
                                    ? 'bg-wyze-gray-100 border border-wyze-gray-400'
                                    : 'bg-white',
                                ].join(' ')}
                              >
                                <img
                                  src={
                                    item.locked
                                      ? '/assets/icon-plus-disabled.svg'
                                      : '/assets/icon-plus.svg'
                                  }
                                  alt=""
                                  className="w-[8px] h-[8px]"
                                />
                              </button>
                            </div>

                            <div className="flex flex-col items-end text-right text-[14px] leading-[16px] min-w-[48px]">
                              {lineCompare !== undefined && (
                                <span className="text-wyze-gray-600 line-through font-medium">
                                  {formatLinePrice(lineCompare, item.priceUnit)}
                                </span>
                              )}
                              <span className="text-wyze-purple font-semibold">
                                {formatLinePrice(lineActive, item.priceUnit)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Fast Shipping */}
            <div className="border-t border-wyze-gray-400 pt-[12px] flex items-center justify-between gap-[12px]">
              <div className="flex items-center gap-[12px]">
                <div className="w-[41px] h-[41px] rounded-[5px] bg-white shrink-0 flex items-center justify-center">
                  <img
                    src={catalog.shipping.icon}
                    alt=""
                    className="w-[29px] h-[29px] object-contain"
                  />
                </div>
                <span className="text-[14px] font-medium text-wyze-obsidian leading-[16px]">
                  {catalog.shipping.title}
                </span>
              </div>
              <div className="flex flex-col items-end text-right text-[14px] leading-[16px]">
                <span className="text-wyze-gray-600 line-through font-medium">
                  ${catalog.shipping.compareAtPrice.toFixed(2)}
                </span>
                <span className="text-wyze-purple font-semibold">
                  {formatLinePrice(catalog.shipping.price)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right column on tablet: Badge + Totals + Actions */}
        <div className="flex flex-col justify-between gap-[10px]">
          <div className="flex items-center justify-between gap-[12px]">
            <div className="flex items-center gap-[12px]">
              <img
                src={catalog.satisfactionBadge.image}
                alt="100% Wyze satisfaction guarantee"
                className="w-[78px] h-[78px] shrink-0 object-contain"
              />
              {/* Tablet-only returns copy */}
              <div className="hidden md:flex xl:hidden flex-col gap-[4px]">
                <p className="text-[15px] font-semibold text-wyze-charcoal leading-tight">
                  {catalog.satisfactionBadge.heading}
                </p>
                <p className="text-[13px] font-medium text-wyze-charcoal/75 leading-[1.3]">
                  {catalog.satisfactionBadge.body}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end justify-center gap-[8px] md:hidden xl:flex">
              <span className="bg-wyze-purple text-white text-[12px] font-medium px-[8px] py-[4px] rounded-[3px] whitespace-nowrap leading-none">
                as low as ${monthlyFinancing.toFixed(2)}/mo
              </span>
              <div className="flex items-baseline gap-[8px] whitespace-nowrap">
                {compareAtTotal > activeTotal && (
                  <span className="text-[18px] font-medium text-wyze-gray-600 line-through leading-[20px]">
                    ${compareAtTotal.toFixed(2)}
                  </span>
                )}
                <span className="text-[24px] font-bold text-wyze-purple leading-[32px]">
                  ${activeTotal.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Tablet-only financing + totals row */}
          <div className="hidden md:flex xl:hidden items-center justify-between gap-[12px] pt-[4px]">
            <span className="bg-wyze-purple text-white text-[12px] font-medium px-[8px] py-[5px] rounded-[3px] whitespace-nowrap leading-none">
              as low as ${monthlyFinancing.toFixed(2)}/mo
            </span>
            <div className="flex items-baseline gap-[8px] whitespace-nowrap">
              {compareAtTotal > activeTotal && (
                <span className="text-[18px] font-medium text-wyze-gray-600 line-through leading-[20px]">
                  ${compareAtTotal.toFixed(2)}
                </span>
              )}
              <span className="text-[24px] font-bold text-wyze-purple leading-[32px]">
                ${activeTotal.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-[8px] pt-[4px]">
            {savings > 0 && (
              <p className="text-[12px] font-semibold text-wyze-teal text-center leading-none">
                Congrats! You’re saving ${savings.toFixed(2)} on your security bundle!
              </p>
            )}
            <button
              type="button"
              className="w-full bg-wyze-purple text-white text-[17px] font-bold py-[13px] px-[16px] rounded-[4px] hover:opacity-95 transition-opacity cursor-pointer"
            >
              Checkout
            </button>
            <button
              type="button"
              className="text-[14px] italic text-wyze-muted-dark underline text-center bg-transparent border-0 p-0 cursor-pointer"
            >
              Save my system for later
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

import type { Product } from '../types/catalog';
import { getActiveVariant, getItemKey, getProductTotalQty } from '../utils/bundleState';

interface ProductCardProps {
  product: Product;
  quantities: Record<string, number>;
  selectedVariantId?: string;
  onSelectVariant: (variantId: string) => void;
  onChangeQty: (key: string, delta: number) => void;
  onLearnMore: (product: Product) => void;
  isOddLastDesktop?: boolean;
}

function formatPrice(amount: number, unit?: string): string {
  if (amount === 0) return 'FREE';
  return `$${amount.toFixed(2)}${unit ?? ''}`;
}

export function ProductCard({
  product,
  quantities,
  selectedVariantId,
  onSelectVariant,
  onChangeQty,
  onLearnMore,
  isOddLastDesktop = false,
}: ProductCardProps) {
  const activeVariant = getActiveVariant(product, selectedVariantId);
  const activeKey = getItemKey(product.id, activeVariant?.id);
  const qty = quantities[activeKey] ?? 0;
  const totalProductQty = getProductTotalQty(product, quantities);
  const isSelected = totalProductQty > 0;

  return (
    <article
      className={[
        'bg-white rounded-[10px] p-[11px] flex flex-row md:flex-col xl:flex-row items-center md:items-stretch xl:items-center gap-[13px] md:gap-[10px] xl:gap-[15px] overflow-hidden border-2 transition-colors',
        isSelected ? 'border-wyze-purple-border' : 'border-transparent',
        isOddLastDesktop ? 'xl:col-span-2 xl:mx-auto xl:w-[calc(50%-7.5px)]' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Product image + optional Save X% badge */}
      <div className="relative shrink-0 w-[101px] h-[137px] md:w-full md:h-[120px] xl:w-[101px] xl:h-[137px] rounded-[5px] bg-white flex items-center justify-center overflow-hidden">
        <img
          src={product.image}
          alt={product.title}
          className="max-h-[100px] max-w-full object-contain"
        />
        {product.badge && (
          <span className="absolute top-0 left-0 bg-wyze-purple text-white text-[12px] font-semibold leading-none px-[6px] py-[4px] rounded-[10px] whitespace-nowrap">
            {product.badge}
          </span>
        )}
      </div>

      {/* Product details */}
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-[10px]">
        <div className="flex flex-col gap-[8px]">
          <h3 className="text-[16px] md:text-[14px] xl:text-[16px] font-semibold text-wyze-charcoal leading-tight tracking-[0.3px]">
            {product.title}
          </h3>
          <p className="text-[12px] md:text-[11px] xl:text-[12px] font-medium text-wyze-charcoal/75 leading-[1.3] tracking-[0.2px]">
            {product.description}{' '}
            <button
              type="button"
              onClick={() => onLearnMore(product)}
              className="text-wyze-link underline font-medium cursor-pointer bg-transparent border-0 p-0 inline"
            >
              Learn More
            </button>
          </p>

          {/* Optional variant chips */}
          {product.variants && product.variants.length > 0 && (
            <div className="flex flex-wrap gap-[6px] items-center pt-[2px]">
              {product.variants.map((variant) => {
                const isActiveChip = activeVariant?.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    aria-pressed={isActiveChip}
                    onClick={() => onSelectVariant(variant.id)}
                    className={[
                      'h-[26px] px-[5px] rounded-[2px] border-[0.5px] flex items-center gap-[4px] text-[10px] font-medium text-wyze-charcoal tracking-[0.4px] cursor-pointer',
                      isActiveChip
                        ? 'bg-wyze-teal-tint border-wyze-teal'
                        : 'bg-white border-[#cccccc]',
                    ].join(' ')}
                  >
                    <img
                      src={variant.image}
                      alt={variant.label}
                      className="w-[20px] h-[20px] object-contain shrink-0 rounded-[3px]"
                    />
                    <span className="leading-none whitespace-nowrap">{variant.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Stepper + Price */}
        <div className="flex flex-wrap items-end justify-between gap-2 pt-[2px]">
          <div className="flex items-center gap-[10px] md:gap-[6px] xl:gap-[10px] py-[4px]">
            <button
              type="button"
              aria-label={`Decrease ${product.title}${activeVariant ? ` (${activeVariant.label})` : ''} quantity`}
              disabled={product.locked || qty === 0}
              onClick={() => onChangeQty(activeKey, -1)}
              className={[
                'w-[20px] h-[20px] rounded-[4px] flex items-center justify-center shrink-0',
                product.locked
                  ? 'bg-wyze-gray-100 border border-wyze-gray-400 cursor-not-allowed'
                  : qty > 0
                    ? 'bg-wyze-gray-200 border border-wyze-gray-200 cursor-pointer'
                    : 'bg-white border-2 border-wyze-gray-300 cursor-default',
              ].join(' ')}
            >
              <span
                aria-hidden="true"
                className={[
                  'text-[14px] font-semibold leading-none select-none',
                  product.locked || qty === 0 ? 'text-wyze-gray-500' : 'text-wyze-obsidian',
                ].join(' ')}
              >
                -
              </span>
            </button>
            <span className="text-[16px] font-medium text-wyze-obsidian leading-[20px] min-w-[10px] text-center">
              {qty}
            </span>
            <button
              type="button"
              aria-label={`Increase ${product.title}${activeVariant ? ` (${activeVariant.label})` : ''} quantity`}
              disabled={product.locked}
              onClick={() => onChangeQty(activeKey, 1)}
              className={[
                'w-[20px] h-[20px] rounded-[4px] flex items-center justify-center shrink-0',
                product.locked
                  ? 'bg-wyze-gray-100 border border-wyze-gray-400 cursor-not-allowed'
                  : 'bg-wyze-gray-200 cursor-pointer',
              ].join(' ')}
            >
              <img
                src={
                  product.locked
                    ? '/assets/icon-plus-disabled.svg'
                    : qty > 0
                      ? '/assets/icon-plus-card.svg'
                      : '/assets/icon-plus-card-inactive.svg'
                }
                alt=""
                className="w-[8px] h-[8px]"
              />
            </button>
          </div>

          <div className="ml-auto flex flex-col items-end justify-center text-right leading-none gap-[3px] tracking-[0.4px]">
            {product.compareAtPrice !== undefined && (
              <span className="text-[15px] md:text-[13px] xl:text-[16px] text-wyze-red line-through">
                {formatPrice(product.compareAtPrice, product.priceUnit)}
              </span>
            )}
            <span className="text-[15px] md:text-[13px] xl:text-[16px] text-wyze-price font-medium">
              {formatPrice(product.price, product.priceUnit)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

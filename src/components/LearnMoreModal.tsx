import type { Product } from '../types/catalog';
import { getActiveVariant } from '../utils/bundleState';
import { Modal } from './Modal';

interface LearnMoreModalProps {
  product: Product;
  selectedVariantId?: string;
  onClose: () => void;
}

function formatPrice(amount: number, unit?: string): string {
  if (amount === 0) return 'FREE';
  return `$${amount.toFixed(2)}${unit ?? ''}`;
}

export function LearnMoreModal({
  product,
  selectedVariantId,
  onClose,
}: LearnMoreModalProps) {
  const activeVariant = getActiveVariant(product, selectedVariantId);
  const displayImage = activeVariant?.image || product.image;

  return (
    <Modal titleId="learn-more-modal-title" onClose={onClose}>
      <div className="flex flex-col gap-[16px]">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-[16px] pr-[24px]">
          <div className="relative w-[120px] h-[120px] shrink-0 rounded-[8px] bg-wyze-gray-100 flex items-center justify-center p-[10px]">
            <img
              src={displayImage}
              alt={product.title}
              className="max-w-full max-h-full object-contain"
            />
            {product.badge && (
              <span className="absolute top-[6px] left-[6px] bg-wyze-purple text-white text-[11px] font-semibold leading-none px-[6px] py-[4px] rounded-[10px]">
                {product.badge}
              </span>
            )}
          </div>

          <div className="flex-1 flex flex-col gap-[8px]">
            <h2
              id="learn-more-modal-title"
              className="text-[20px] font-semibold text-wyze-charcoal leading-tight"
            >
              {product.title}
            </h2>
            <p className="text-[14px] text-wyze-charcoal/80 leading-[1.4]">
              {product.description}
            </p>
            <div className="flex items-baseline gap-[8px] pt-[2px]">
              {product.compareAtPrice !== undefined && (
                <span className="text-[15px] text-wyze-red line-through">
                  {formatPrice(product.compareAtPrice, product.priceUnit)}
                </span>
              )}
              <span className="text-[18px] font-bold text-wyze-purple">
                {formatPrice(product.price, product.priceUnit)}
              </span>
            </div>
          </div>
        </div>

        {product.variants && product.variants.length > 0 && (
          <div className="border-t border-wyze-gray-400 pt-[12px] flex flex-col gap-[8px]">
            <span className="text-[12px] font-semibold uppercase tracking-[0.4px] text-wyze-gray-600">
              Available Finishes
            </span>
            <div className="flex flex-wrap gap-[8px]">
              {product.variants.map((variant) => (
                <div
                  key={variant.id}
                  className={[
                    'flex items-center gap-[6px] px-[8px] py-[4px] rounded-[4px] border text-[12px] font-medium text-wyze-charcoal',
                    activeVariant?.id === variant.id
                      ? 'bg-wyze-teal-tint border-wyze-teal'
                      : 'bg-white border-wyze-gray-400',
                  ].join(' ')}
                >
                  <img
                    src={variant.image}
                    alt={variant.label}
                    className="w-[20px] h-[20px] object-contain"
                  />
                  <span>{variant.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {product.locked && (
          <p className="text-[12px] text-wyze-muted-dark bg-wyze-surface rounded-[6px] px-[12px] py-[8px]">
            Included automatically at no extra cost when you select any camera in Step 1.
          </p>
        )}

        <div className="flex justify-end pt-[4px]">
          <button
            type="button"
            onClick={onClose}
            className="px-[18px] py-[9px] rounded-[4px] bg-wyze-purple text-white text-[14px] font-semibold cursor-pointer border-0 hover:opacity-95"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}

import type { Product, StepConfig } from '../types/catalog';
import { ProductCard } from './ProductCard';

interface AccordionStepProps {
  step: StepConfig;
  totalSteps: number;
  isOpen: boolean;
  onToggle: () => void;
  onNext?: () => void;
}

function countDistinctSelectedProducts(products: Product[]): number {
  return products.filter((product) => {
    if (product.variants && product.variants.length > 0) {
      return product.variants.some((v) => v.initialQty > 0);
    }
    return (product.initialQty ?? 0) > 0;
  }).length;
}

export function AccordionStep({
  step,
  totalSteps,
  isOpen,
  onToggle,
  onNext,
}: AccordionStepProps) {
  const selectedCount = countDistinctSelectedProducts(step.products);
  const hasOddCount = step.products.length % 2 === 1 && step.products.length > 1;

  return (
    <section
      aria-labelledby={`step-heading-${step.id}`}
      className={
        isOpen
          ? 'bg-wyze-surface rounded-[10px] pt-[15px] w-full'
          : 'bg-white w-full pt-[5px]'
      }
    >
      {/* Eyebrow */}
      <div className="px-[15px] pb-[5px]">
        <span
          className={[
            'block font-medium uppercase tracking-[1.6px] text-wyze-muted-dark leading-none',
            isOpen ? 'text-[12px]' : 'text-[10px]',
          ].join(' ')}
        >
          Step {step.stepNumber} of {totalSteps}
        </span>
      </div>

      {/* Header + Content */}
      <div
        className={[
          'border-t-[0.5px] border-wyze-charcoal px-[15px]',
          isOpen ? 'py-[20px] flex flex-col gap-[15px]' : 'border-b-[0.5px] py-[20px]',
        ].join(' ')}
      >
        <button
          id={`step-heading-${step.id}`}
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className="w-full flex items-center justify-between gap-[12px] text-left cursor-pointer bg-transparent border-0 p-0"
        >
          <span className="flex items-center gap-[8px] min-w-0 flex-1">
            <img
              src={step.icon}
              alt=""
              className="w-[26px] h-[26px] shrink-0 object-contain"
            />
            <span className="text-[20px] sm:text-[22px] font-semibold text-wyze-obsidian leading-none truncate">
              {step.title}
            </span>
          </span>

          <span className="flex items-center gap-[6px] shrink-0">
            <span className="text-[14px] font-medium text-wyze-purple leading-[16px] whitespace-nowrap">
              {selectedCount} selected
            </span>
            <img
              src={isOpen ? '/assets/chevron-up.svg' : '/assets/chevron-down.svg'}
              alt=""
              className="w-[12px] h-[12px] shrink-0"
            />
          </span>
        </button>

        {isOpen && (
          <div className="flex flex-col gap-[15px] w-full">
            <div className="grid grid-cols-1 md:grid-cols-5 xl:grid-cols-2 gap-[15px] md:gap-[10px] xl:gap-[15px] w-full">
              {step.products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isOddLastDesktop={hasOddCount && index === step.products.length - 1}
                />
              ))}
            </div>

            {step.nextLabel && onNext && (
              <div className="flex justify-center w-full pt-[2px]">
                <button
                  type="button"
                  onClick={onNext}
                  className="h-[39px] px-[24px] py-[5px] rounded-[7px] border border-wyze-purple text-wyze-purple text-[18px] font-semibold leading-[24px] bg-transparent hover:bg-wyze-purple/5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {step.nextLabel}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

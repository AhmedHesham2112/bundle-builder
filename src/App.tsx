import { useEffect, useRef, useState } from 'react';
import catalogJson from './data/catalog.json';
import type { CatalogData, Product } from './types/catalog';
import { AccordionStep } from './components/AccordionStep';
import { CheckoutModal } from './components/CheckoutModal';
import { LearnMoreModal } from './components/LearnMoreModal';
import { ReviewPanel } from './components/ReviewPanel';
import {
  isItemLocked,
  syncLockedRequiredItems,
  updateQuantity,
} from './utils/bundleState';
import { loadBundleState, saveBundleState } from './utils/storage';

const catalog = catalogJson as CatalogData;

export function App() {
  const [initialState] = useState(() => loadBundleState(catalog));
  const [openStepId, setOpenStepId] = useState<string>(initialState.openStepId);
  const [quantities, setQuantities] = useState<Record<string, number>>(initialState.quantities);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(
    initialState.selectedVariants,
  );
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [learnMoreProduct, setLearnMoreProduct] = useState<Product | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<'saved' | 'error' | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const handleToggleStep = (stepId: string) => {
    setOpenStepId((prev) => (prev === stepId ? '' : stepId));
  };

  const handleSelectVariant = (productId: string, variantId: string) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [productId]: variantId,
    }));
  };

  const handleChangeQuantity = (key: string, delta: number) => {
    const locked = isItemLocked(catalog, key);
    setQuantities((prev) => syncLockedRequiredItems(catalog, updateQuantity(prev, key, delta, locked)));
  };

  const handleSaveForLater = () => {
    const saved = saveBundleState(catalog, {
      quantities,
      selectedVariants,
      openStepId,
    });
    setSaveFeedback(saved ? 'saved' : 'error');

    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setSaveFeedback(null);
      feedbackTimerRef.current = null;
    }, 4000);
  };

  return (
    <main className="min-h-screen bg-white">
      <div className="max-w-[1197px] mx-auto px-[15px] md:px-[24px] xl:px-0 pt-[16px] md:pt-[32px] xl:pt-[49px] pb-[48px]">
        {/* Mobile-only top heading */}
        <h1 className="md:hidden text-[26px] font-bold text-wyze-obsidian text-center pb-[16px] leading-tight">
          Let’s get started!
        </h1>

        <div className="flex flex-col xl:flex-row items-start gap-[24px] xl:gap-[30px]">
          {/* Left column: 4-step accordion */}
          <div className="w-full xl:w-[768px] flex flex-col gap-[13px]">
            {catalog.steps.map((step, index) => {
              const nextStep = catalog.steps[index + 1];
              return (
                <AccordionStep
                  key={step.id}
                  step={step}
                  totalSteps={catalog.steps.length}
                  isOpen={openStepId === step.id}
                  quantities={quantities}
                  selectedVariants={selectedVariants}
                  onSelectVariant={handleSelectVariant}
                  onChangeQty={handleChangeQuantity}
                  onLearnMore={setLearnMoreProduct}
                  onToggle={() => handleToggleStep(step.id)}
                  onNext={nextStep ? () => setOpenStepId(nextStep.id) : undefined}
                />
              );
            })}
          </div>

          {/* Right column (desktop) / Bottom (tablet & mobile): Review panel */}
          <ReviewPanel
            catalog={catalog}
            quantities={quantities}
            onChangeQty={handleChangeQuantity}
            onCheckout={() => setIsCheckoutOpen(true)}
            onSaveForLater={handleSaveForLater}
            saveFeedback={saveFeedback}
          />
        </div>
      </div>

      {isCheckoutOpen && (
        <CheckoutModal
          catalog={catalog}
          quantities={quantities}
          onClose={() => setIsCheckoutOpen(false)}
        />
      )}

      {learnMoreProduct && (
        <LearnMoreModal
          product={learnMoreProduct}
          selectedVariantId={selectedVariants[learnMoreProduct.id]}
          onClose={() => setLearnMoreProduct(null)}
        />
      )}
    </main>
  );
}

export default App;

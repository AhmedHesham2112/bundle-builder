export type ReviewCategory = 'Cameras' | 'Sensors' | 'Accessories' | 'Plan';

export interface ProductVariant {
  id: string;
  label: string;
  image: string;
  initialQty: number;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  image: string;
  badge?: string;
  compareAtPrice?: number;
  price: number;
  priceUnit?: string;
  locked?: boolean;
  isPlan?: boolean;
  initialQty?: number;
  variants?: ProductVariant[];
}

export interface StepConfig {
  id: string;
  stepNumber: number;
  title: string;
  icon: string;
  reviewCategory: ReviewCategory;
  nextLabel?: string;
  products: Product[];
}

export interface ShippingConfig {
  title: string;
  icon: string;
  compareAtPrice: number;
  price: number;
}

export interface CatalogData {
  steps: StepConfig[];
  shipping: ShippingConfig;
  reviewCategoriesOrder: ReviewCategory[];
  financingMonthlyDivisor: number;
  satisfactionBadge: {
    image: string;
    heading: string;
    body: string;
  };
}

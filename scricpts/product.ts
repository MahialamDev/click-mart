export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number | null;
  discountPercent: number;
  currency: "BDT";
  rating: number;
  reviewCount: number;
  stock: number;
  inStock: boolean;
  shortDescription: string;
  description: string;
  features: string[];
  specifications: Record<string, string>;
  tags: string[];
  image: string;
  images: string[];
  isFeatured: boolean;
  isHotDeal: boolean;
  warrantyMonths: number;
  createdAt: string;
}

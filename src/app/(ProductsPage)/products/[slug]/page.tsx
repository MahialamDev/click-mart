import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ApiResponse } from '@/lib/api-response';
import type { Product } from '@/types/product';
import axiosInstance from '@/Hooks/axiosInstance';

import ProductGallery from '@/components/products/details/ProductGallery';
import ProductInfo from '@/components/products/details/ProductInfo';
import ProductActions from '@/components/products/details/ProductActions';
import ProductServiceBadges from '@/components/products/details/ProductServiceBadges';
import ProductTabs from '@/components/products/details/ProductTabs';
import ProductDescription from '@/components/products/details/ProductDescription';
import ProductReviews from '@/components/products/details/ProductReviews';

type Props = {
  params: Promise<{ slug: string }>;
};



async function getProduct(slug: string): Promise<Product | null> {
  const id = slug.split("-").pop();
  if (!id) return null;

  const response = await axiosInstance.get<ApiResponse<Product>>(
    `/products/${id}`,
    {
      validateStatus: (status) =>
        status === 404 || (status >= 200 && status < 300),
    },
  );

  if (response.status === 404 || !response.data.success || !response.data.data) {
    return null;
  }

  return response.data.data;
}

function getProductId(slug: string): string {
  const id = slug.split("-").pop();

  if (!id) {
    notFound();
  }

  return id;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return {
      title: "Product Not Found | ClickMart",
    };
  }

  const description =
    product.description && product.description.length > 160
      ? product.description.slice(0, 157) + "..."
      : product.description || '';

  return {
    title: `${product.title} | ClickMart`,
    description,
    openGraph: {
      title: product.title,
      description,
      images: product.images?.[0]
        ? [
            {
              url: product.images[0].url,
              alt: product.title,
            },
          ]
        : [],
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  const id = getProductId(slug)
  if (!product) {
    notFound();
  }

  return (
    <main className="bg-base-100 min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Main Product Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left Column - Gallery */}
          <ProductGallery
            images={product.images || []}
            title={product.title}
            discount={product.discount != null ? String(product.discount) : undefined}
          />

          {/* Right Column - Meta & Purchasing */}
          <div className="lg:col-span-6 space-y-6">
            <ProductInfo
              title={product.title}
              brand={product.brand}
              sku={product.sku}
              rating={product.rating}
              totalReviews={product.totalReviews}
              totalSold={product.totalSold}
              stock={product.stock}
              price={product.price}
              originalPrice={product.originalPrice}
              store={product.store}
            />

            <ProductActions
              colors={product.colors || []}
              stock={product.stock}
              product={{
                id: product.id,
                title: product.title,
                price: product.price,
                originalPrice: product.originalPrice,
                sku: product.sku,
                storeId: product.storeId,
                stock: product.stock,
                images: product.images || [],
              }}
            />

            <ProductServiceBadges />
          </div>
        </div>

        {/* Tabbed Content */}
        <ProductTabs
          reviewCount={product.totalReviews}
          descriptionChild={
            <ProductDescription
              description={product.description}
              features={product.features || []}
            />
          }
          reviewsChild={<ProductReviews productId={id} />}
        />
      </div>
    </main>
  );
}
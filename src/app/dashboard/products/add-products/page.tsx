import ProductForm from "./ProductForm";

interface PageProps {
  searchParams: Promise<{ edit?: string | string[] }>;
}

export default async function AddProductsPage({ searchParams }: PageProps) {
  const { edit } = await searchParams;
  const productId = Array.isArray(edit) ? edit[0] ?? null : edit ?? null;
  return <ProductForm productId={productId} />;
}

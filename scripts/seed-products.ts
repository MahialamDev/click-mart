import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
const apiBaseUrl = "http://localhost:3000";

interface ApiEnvelope {
  success: boolean;
  message?: string;
  statusCode?: number;
  data?: unknown;
}

interface ProductCategory {
  id: string;
  name: string;
  slug: string;
}

interface NormalizedProduct {
  title: string;
  brand: string;
  categoryName: string;
  description: string;
  sku: string;
  price: number;
  originalPrice: number | null;
  discount: string | null;
  rating: number;
  totalReviews: number;
  stock: number;
  features: string[];
  imageReferences: string[];
}

interface ProductImagePayload {
  url: string;
  alt: string;
  sortOrder: number;
}

let accessToken = "";
let refreshToken = "";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const isMissingFileError = (error: unknown): boolean =>
  isRecord(error) && error.code === "ENOENT";

const formatJson = (value: unknown): string => {
  const formatted = JSON.stringify(value, null, 2);
  return formatted === undefined ? String(value) : formatted;
};

const isValidHttpsUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
};

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const requireString = (
  record: Record<string, unknown>,
  field: string,
): string => {
  const value = record[field];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Field "${field}" must be a non-empty string.`);
  }
  return value.trim();
};

const parseNumber = (
  value: unknown,
  field: string,
  options: { integer?: boolean; minimum?: number; maximum?: number } = {},
): number => {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim().length > 0
        ? Number(value)
        : Number.NaN;

  if (!Number.isFinite(parsed)) {
    throw new Error(`Field "${field}" must be a finite number.`);
  }
  if (options.integer && !Number.isInteger(parsed)) {
    throw new Error(`Field "${field}" must be an integer.`);
  }
  if (options.minimum !== undefined && parsed < options.minimum) {
    throw new Error(`Field "${field}" must be at least ${options.minimum}.`);
  }
  if (options.maximum !== undefined && parsed > options.maximum) {
    throw new Error(`Field "${field}" must be at most ${options.maximum}.`);
  }
  return parsed;
};

const parseProduct = (value: unknown): NormalizedProduct => {
  if (!isRecord(value)) {
    throw new Error("Each product entry must be a JSON object.");
  }

  const price = parseNumber(value.price, "price", { minimum: 0.01 });
  const originalPrice =
    value.originalPrice === null || value.originalPrice === undefined
      ? null
      : parseNumber(value.originalPrice, "originalPrice", { minimum: 0 });
  const discountPercent =
    value.discountPercent === undefined
      ? 0
      : parseNumber(value.discountPercent, "discountPercent", {
          minimum: 0,
          maximum: 100,
        });
  const rating =
    value.rating === undefined
      ? 0
      : parseNumber(value.rating, "rating", { minimum: 0, maximum: 5 });
  const totalReviews =
    value.reviewCount === undefined
      ? 0
      : parseNumber(value.reviewCount, "reviewCount", {
          integer: true,
          minimum: 0,
        });
  const stock = parseNumber(value.stock, "stock", {
    integer: true,
    minimum: 0,
  });

  let features: string[] = [];
  if (value.features !== undefined) {
    if (!Array.isArray(value.features)) {
      throw new Error('Field "features" must be an array of strings.');
    }
    features = value.features.map((feature, index) => {
      if (typeof feature !== "string" || feature.trim().length === 0) {
        throw new Error(`Feature at index ${index} must be a non-empty string.`);
      }
      return feature.trim();
    });
  }

  let rawImageReferences: unknown[];
  if (Array.isArray(value.images) && value.images.length > 0) {
    rawImageReferences = value.images;
  } else if (value.images !== undefined && !Array.isArray(value.images)) {
    throw new Error('Field "images" must be an array of image paths or URLs.');
  } else if (typeof value.image === "string" && value.image.trim()) {
    rawImageReferences = [value.image];
  } else {
    rawImageReferences = [];
  }

  const imageReferences = [
    ...new Set(
      rawImageReferences.map((image, index) => {
        if (typeof image !== "string" || image.trim().length === 0) {
          throw new Error(`Image at index ${index} must be a non-empty string.`);
        }
        return image.trim();
      }),
    ),
  ];

  if (imageReferences.length === 0) {
    throw new Error("At least one product image is required.");
  }

  return {
    title: requireString(value, "name"),
    brand: requireString(value, "brand"),
    categoryName: requireString(value, "category"),
    description: requireString(value, "description"),
    sku: requireString(value, "sku"),
    price,
    originalPrice,
    discount:
      discountPercent > 0 ? `${discountPercent}% OFF` : null,
    rating,
    totalReviews,
    stock,
    features,
    imageReferences,
  };
};

const readJsonResponse = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(
      `Expected a JSON response from ${response.url} (HTTP ${response.status}); received: ${text.slice(0, 1000)}`,
    );
  }
};

const apiFailure = (
  endpoint: string,
  response: Response,
  payload: unknown,
): Error =>
  new Error(
    `API request ${endpoint} failed (HTTP ${response.status}):\n${formatJson(payload)}`,
  );

const cookieHeader = (): string =>
  `accessToken=${accessToken}; refreshToken=${refreshToken}`;

const refreshAccessToken = async (): Promise<void> => {
  const response = await fetch(`${apiBaseUrl}/api/auth/refresh`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      Cookie: cookieHeader(),
    },
  });
  const payload = await readJsonResponse(response);

  if (
    !response.ok ||
    !isRecord(payload) ||
    payload.success !== true
  ) {
    throw apiFailure("/api/auth/refresh", response, payload);
  }

  const setCookie = response.headers.get("set-cookie");
  const refreshedToken = setCookie?.match(/(?:^|,\s*)accessToken=([^;]+)/)?.[1];
  if (!refreshedToken) {
    throw new Error(
      "The refresh endpoint succeeded but did not return an accessToken cookie.",
    );
  }
  accessToken = decodeURIComponent(refreshedToken);
};

const requestApi = async (
  endpoint: string,
  init: RequestInit = {},
): Promise<ApiEnvelope> => {
  const send = () => {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    headers.set("Authorization", `Bearer ${accessToken}`);
    headers.set("Cookie", cookieHeader());
    return fetch(`${apiBaseUrl}${endpoint}`, { ...init, headers });
  };

  let response = await send();
  if (response.status === 401) {
    await refreshAccessToken();
    response = await send();
  }

  const payload = await readJsonResponse(response);
  if (
    !response.ok ||
    !isRecord(payload) ||
    payload.success !== true
  ) {
    throw apiFailure(endpoint, response, payload);
  }
  return {
    success: true,
    ...(typeof payload.message === "string"
      ? { message: payload.message }
      : {}),
    ...(typeof payload.statusCode === "number"
      ? { statusCode: payload.statusCode }
      : {}),
    data: payload.data,
  };
};

const parseCategory = (value: unknown): ProductCategory => {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.slug !== "string"
  ) {
    throw new Error("The category API returned an invalid category record.");
  }
  return { id: value.id, name: value.name, slug: value.slug };
};

const loadCategories = async (): Promise<ProductCategory[]> => {
  const response = await requestApi("/api/products/categories");
  if (!Array.isArray(response.data)) {
    throw new Error("The category API response did not contain a category list.");
  }
  return response.data.map(parseCategory);
};

const findOrCreateCategory = async (
  name: string,
  categories: ProductCategory[],
): Promise<ProductCategory> => {
  const slug = slugify(name);
  if (!slug) {
    throw new Error(`Could not create a URL slug for category "${name}".`);
  }

  const existing = categories.find(
    (category) =>
      category.name.toLowerCase() === name.toLowerCase() ||
      category.slug === slug,
  );
  if (existing) return existing;

  const response = await requestApi("/api/products/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, slug, isActive: true }),
  });
  const category = parseCategory(response.data);
  categories.push(category);
  return category;
};

const isInsideDirectory = (directory: string, candidate: string): boolean => {
  const relativePath = path.relative(directory, candidate);
  return (
    relativePath === "" ||
    (relativePath !== ".." &&
      !relativePath.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relativePath))
  );
};

const imageCandidates = (
  reference: string,
  dataDirectory: string,
): string[] => {
  const normalizedReference = reference
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  const filename = path.basename(normalizedReference);
  const candidates = [
    [dataDirectory, normalizedReference],
    [dataDirectory, filename],
    [path.join(projectRoot, "public"), normalizedReference],
    [path.join(projectRoot, "public"), filename],
  ];

  return candidates.flatMap(([directory, relativePath]) => {
    const resolved = path.resolve(directory, relativePath);
    return isInsideDirectory(directory, resolved) ? [resolved] : [];
  });
};

const readLocalImage = async (
  reference: string,
  dataDirectory: string,
): Promise<{ filePath: string; content: Buffer }> => {
  for (const candidate of imageCandidates(reference, dataDirectory)) {
    try {
      return { filePath: candidate, content: await readFile(candidate) };
    } catch (error) {
      if (!isMissingFileError(error)) throw error;
    }
  }
  throw new Error(
    `Local product image "${reference}" was not found beside the product JSON or in public/.`,
  );
};

const imageMimeType = (filePath: string): string => {
  const extension = path.extname(filePath).toLowerCase();
  const mimeTypes: Record<string, string> = {
    ".avif": "image/avif",
    ".gif": "image/gif",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
  };
  return mimeTypes[extension] ?? "application/octet-stream";
};

const uploadLocalImage = async (
  reference: string,
  dataDirectory: string,
): Promise<string> => {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();
  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET in .env to upload local images.",
    );
  }

  const { filePath, content } = await readLocalImage(reference, dataDirectory);
  const formData = new FormData();
  formData.append(
    "file",
    new Blob([new Uint8Array(content)], { type: imageMimeType(filePath) }),
    path.basename(filePath),
  );
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", "click_mart_products");

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: "POST", body: formData },
  );
  const payload = await readJsonResponse(response);
  if (!response.ok) {
    throw new Error(
      `Cloudinary upload failed for "${reference}" (HTTP ${response.status}):\n${formatJson(payload)}`,
    );
  }
  if (
    !isRecord(payload) ||
    typeof payload.secure_url !== "string" ||
    !isValidHttpsUrl(payload.secure_url)
  ) {
    throw new Error(
      `Cloudinary did not return a valid HTTPS secure_url for "${reference}".`,
    );
  }
  return payload.secure_url;
};

const resolveImageUrl = async (
  reference: string,
  dataDirectory: string,
): Promise<{ url: string; uploaded: boolean }> => {
  if (/^https:\/\//i.test(reference)) {
    if (!isValidHttpsUrl(reference)) {
      throw new Error(`Image URL "${reference}" is not a valid HTTPS URL.`);
    }
    return { url: new URL(reference).toString(), uploaded: false };
  }
  if (/^http:\/\//i.test(reference)) {
    throw new Error(`Image URL "${reference}" must use HTTPS.`);
  }

  return {
    url: await uploadLocalImage(reference, dataDirectory),
    uploaded: true,
  };
};

const loadDataset = async (): Promise<{
  dataPath: string;
  products: unknown[];
}> => {
  const candidates = [
    path.join(projectRoot, "scripts", "products.json"),
    path.join(projectRoot, "scricpts", "products.json"),
  ];

  for (const candidate of candidates) {
    try {
      const contents = await readFile(candidate, "utf8");
      const parsed: unknown = JSON.parse(contents);
      if (!Array.isArray(parsed)) {
        throw new Error(`Expected an array of products in ${candidate}.`);
      }
      return { dataPath: candidate, products: parsed };
    } catch (error) {
      if (isMissingFileError(error)) continue;
      throw error;
    }
  }

  throw new Error(
    "Product data was not found. Expected scripts/products.json or the existing scricpts/products.json.",
  );
};

const main = async (): Promise<void> => {
  accessToken = process.env.SEED_ACCESS_TOKEN?.trim() ?? "";
  refreshToken = process.env.SEED_REFRESH_TOKEN?.trim() ?? "";
  if (!accessToken || !refreshToken) {
    throw new Error(
      "Set SEED_ACCESS_TOKEN and SEED_REFRESH_TOKEN in .env before seeding.",
    );
  }

  const { dataPath, products } = await loadDataset();
  if (products.length === 0) {
    throw new Error(`No products found in ${dataPath}.`);
  }
  const dataDirectory = path.dirname(dataPath);
  const categories = await loadCategories();

  console.info(`[seed] Loaded ${products.length} products from ${dataPath}.`);
  console.warn(
    "[seed] JSON-only fields not stored by the current Product schema/API are omitted: currency, inStock, shortDescription, specifications, tags, isFeatured, isHotDeal, and warrantyMonths. Product IDs/slugs and timestamps are generated by the API/Prisma.",
  );

  let createdCount = 0;
  let failedCount = 0;

  for (const [index, rawProduct] of products.entries()) {
    const displayName =
      isRecord(rawProduct) && typeof rawProduct.name === "string"
        ? rawProduct.name
        : `product at index ${index}`;
    let uploadedImageCount = 0;

    try {
      const product = parseProduct(rawProduct);
      const category = await findOrCreateCategory(
        product.categoryName,
        categories,
      );
      const images: ProductImagePayload[] = [];

      for (const [sortOrder, imageReference] of product.imageReferences.entries()) {
        const resolvedImage = await resolveImageUrl(
          imageReference,
          dataDirectory,
        );
        if (resolvedImage.uploaded) uploadedImageCount += 1;
        images.push({
          url: resolvedImage.url,
          alt: product.title,
          sortOrder,
        });
      }

      const payload = {
        title: product.title,
        brand: product.brand,
        categoryId: category.id,
        price: product.price,
        originalPrice: product.originalPrice,
        discount: product.discount,
        rating: product.rating,
        totalReviews: product.totalReviews,
        stock: product.stock,
        sku: product.sku,
        description: product.description,
        images,
        features: product.features.map((title) => ({ title })),
      };

      await requestApi("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const imageProgress =
        uploadedImageCount > 0
          ? `uploaded ${uploadedImageCount} image(s)`
          : `reused ${images.length} existing HTTPS image URL(s)`;
      console.info(
        `[${index + 1}/${products.length}] ${imageProgress} and created product: ${product.title}`,
      );
      createdCount += 1;
    } catch (error) {
      const uploadNote =
        uploadedImageCount > 0
          ? ` (uploaded ${uploadedImageCount} image(s) before failure)`
          : "";
      console.error(
        `[${index + 1}/${products.length}] Failed to seed ${displayName}${uploadNote}:\n${errorMessage(error)}`,
      );
      failedCount += 1;
    }
  }

  console.info(
    `[seed] Finished: ${createdCount} created, ${failedCount} failed.`,
  );
  if (failedCount > 0) process.exitCode = 1;
};

main().catch((error: unknown) => {
  console.error(`[seed] Fatal error: ${errorMessage(error)}`);
  process.exitCode = 1;
});

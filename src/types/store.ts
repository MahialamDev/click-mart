export type StoreStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

export interface ProductStore {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  status: StoreStatus;
}

export interface StoreApplication {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  banner: string | null;
  description: string | null;
  phone: string | null;
  address: string | null;
  status: StoreStatus;
  ownerId?: string;
  createdAt: string;
  updatedAt?: string;
  owner?: {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
  };
  productCount?: number;
}

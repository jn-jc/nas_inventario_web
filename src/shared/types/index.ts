export type Product = {
  id: number;
  sku?: string | null;
  name: string;
  categoryId: number;
  category?: { id: number; name: string } | null;
  brandName?: string;
  costPrice: string | number;
  salePrice: string | number;
  currentStock: number;
  minStock: number;
  isActive: boolean;
  supplierId?: number | null;
  supplier?: { name: string };
  storeId: number;
  store?: { name: string };
  variants?: ProductVariant[];
};
export type ProductVariant = { id: number; productId: number; name: string; sku: string; costPriceOverride?: string | number | null; salePriceOverride?: string | number | null; currentStock: number; minStock: number; isActive: boolean };
export type Category = { id: number; name: string; slug: string; isActive: boolean; _count?: { products: number } };
export type Movement = {
  id: number;
  type: "IN" | "OUT";
  reason: string;
  quantity: number;
  createdAt: string;
  product: { name: string; sku?: string | null };
  variant?: { name: string; sku: string } | null;
};
export type Store = {
  id: number;
  name: string;
  niche: string;
  isActive: boolean;
  _count?: { products: number };
};
export type User = {
  id: number;
  email: string;
  name: string;
  role: "ADMIN" | "VIEWER";
  createdAt: string;
};
export type Expense = {
  id: number;
  amount: string | number;
  description: string;
  category: string;
  expenseDate: string;
  paymentMethod: string;
  reference?: string | null;
  notes?: string | null;
  storeId?: number | null;
  store?: { id: number; name: string } | null;
  responsibleUser: { id: number; name: string; email: string };
  recordedBy: { id: number; name: string; email: string };
  voidedAt?: string | null;
  voidReason?: string | null;
  voidedBy?: { id: number; name: string; email: string } | null;
};
export type Stats = {
  inventoryValue: number;
  inventoryTotal: number;
  inventoryByStore: { storeId: number; name: string; value: number }[];
  lowStock: Product[];
  today: { entries: number; exits: number; movements: number };
};

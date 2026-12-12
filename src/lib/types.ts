export type ProductCategory = "gio" | "cha-moc";

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: ProductCategory;
  pricePerKg: number;
  badge?: string;
  description: string;
  ingredients: string;
  preservation: string;
  variants?: string[];
  image: string;
  available: boolean;
  sortOrder: number;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  phone: string;
  zaloPhone: string;
  notificationEmail: string;
  address: string;
  deliveryLocalNote: string;
  deliveryProvinceNote: string;
  openHours: string;
  bankNote: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  variant?: string;
  pricePerKg: number;
  weightKg: number;
  lineTotal: number;
}

export type DeliveryMethod = "local" | "province";
export type PackagingOption = "banana-leaf" | "vacuum" | "sliced";
export type OrderStatus =
  | "new"
  | "confirmed"
  | "preparing"
  | "shipping"
  | "completed"
  | "cancelled";

export type EmailChannel = "resend" | "smtp" | "formsubmit" | "pending" | "none";
export type EmailStatus = "sent" | "needs_activation" | "pending_client" | "failed";

export interface Order {
  id: string;
  code: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  address: string;
  preferredTime: string;
  packaging: PackagingOption;
  note: string;
  items: OrderItem[];
  totalWeightKg: number;
  subtotal: number;
  emailStatus: EmailStatus;
  emailChannel: EmailChannel;
  emailError?: string;
}

export interface CartItem {
  key: string;
  productId: string;
  productName: string;
  variant?: string;
  pricePerKg: number;
  weightKg: number;
  image: string;
}

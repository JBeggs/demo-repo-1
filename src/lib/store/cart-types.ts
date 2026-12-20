export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  image?: string;
  price: string;
  quantity: number;
};

export type StoreCart = {
  lines: CartLine[];
  subtotal: string;
  shipping: string;
  total: string;
  currency: string;
};

export type CheckoutCustomer = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

export type CheckoutShippingAddress = {
  street: string;
  suburb?: string;
  city: string;
  province?: string;
  postalCode: string;
  country: string;
};

export type DeliveryMethod = 'standard' | 'collect';

export type PaymentMethod = 'yoco' | 'payfast' | 'cash';

export type CheckoutPayload = {
  customer: CheckoutCustomer;
  shippingAddress: CheckoutShippingAddress;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  notes?: string;
  /** Guest opts in to create a tenant-scoped customer account */
  createAccount?: boolean;
  accountPassword?: string;
};

export type StoreOrder = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: PaymentMethod;
  total: string;
  customerEmail: string;
  customerName: string;
  createdAt: string;
  deliveryMethod: DeliveryMethod;
};

export type ContactLead = {
  id: string;
  createdAt: string;
  payload: Record<string, string>;
  source?: string;
};
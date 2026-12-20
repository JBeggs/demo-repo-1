import { BackendApiError } from './backend-api-error';

const FRIENDLY: Record<string, string> = {
  OUT_OF_STOCK: 'Something in your cart is out of stock. Update quantities or remove items, then try again.',
  CART_EMPTY: 'Your cart is empty.',
  INVALID_CART: 'Your cart session expired. Refresh the page and add items again.',
  PRODUCT_NOT_FOUND: 'A product in your cart is no longer available.',
  PAYMENT_UNAVAILABLE: 'That payment method is not available for this store.',
  VALIDATION_ERROR: 'Please check your details and try again.',
  CUSTOMER_PROFILE_FORBIDDEN: 'Store owners use the dashboard for account settings, not shopper profiles.',
};

export function throwFromStorefrontResponse(
  res: Response,
  data: unknown,
  fallback = 'Request failed'
): never {
  const body = data as { success?: boolean; error?: { code?: string; message?: string } };
  const code = body?.error?.code || 'REQUEST_FAILED';
  const message =
    (code && FRIENDLY[code]) ||
    (typeof body?.error?.message === 'string' ? body.error.message : fallback);
  throw new BackendApiError({ status: res.status, code, userMessage: message });
}

export function unwrapStorefrontData<T>(data: unknown): T {
  const body = data as { success?: boolean; data?: T };
  if (body && typeof body === 'object' && 'data' in body) {
    return body.data as T;
  }
  return data as T;
}
import type { CartLine } from './cart-types';

export type OrderEnquiryCustomer = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
};

export function buildOrderEnquiryMessage(input: {
  lines: CartLine[];
  customer: OrderEnquiryCustomer;
  subtotal: string;
  shipping: string;
  total: string;
  notes?: string;
  deliveryMethod?: 'standard' | 'collect';
}): string {
  const name = [input.customer.firstName, input.customer.lastName].filter(Boolean).join(' ').trim();
  const lines = input.lines.map(
    (l) => `- ${l.name} × ${l.quantity} @ ${l.price}`
  );
  const parts = [
    'Hi, I would like to place an order:',
    '',
    ...lines,
    '',
    `Subtotal: ${input.subtotal}`,
    input.deliveryMethod === 'collect'
      ? 'Delivery: Collection'
      : `Shipping: ${input.shipping}`,
    `Total: ${input.total}`,
    '',
    name ? `Name: ${name}` : undefined,
    input.customer.email ? `Email: ${input.customer.email}` : undefined,
    input.customer.phone?.trim() ? `Phone: ${input.customer.phone.trim()}` : undefined,
    input.notes?.trim() ? `Notes: ${input.notes.trim()}` : undefined,
  ].filter(Boolean);
  return parts.join('\n');
}

export function whatsappOrderHref(phone: string, message: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 9) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function mailtoOrderHref(email: string, message: string, subject = 'New order'): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}
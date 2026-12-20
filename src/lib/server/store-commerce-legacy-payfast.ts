import { createHash } from 'crypto';
import type { StoreOrder } from '@/lib/store/cart-types';

/** Fallback when backend PayFast is unavailable (local env keys only). */
export function buildPayfastForm(order: StoreOrder, itemName: string): Record<string, string> {
  const merchantId = process.env.PAYFAST_MERCHANT_ID || '';
  const merchantKey = process.env.PAYFAST_MERCHANT_KEY || '';
  const passphrase = process.env.PAYFAST_PASSPHRASE || '';
  const sandbox = process.env.PAYFAST_SANDBOX !== 'false';
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  if (!merchantId || !merchantKey) {
    throw new Error('PayFast merchant credentials are not configured on the server');
  }

  const fields: Record<string, string> = {
    merchant_id: merchantId,
    merchant_key: merchantKey,
    return_url: `${origin}/checkout/success?order=${order.orderNumber}`,
    cancel_url: `${origin}/checkout`,
    notify_url: `${origin}/api/store/payfast/notify`,
    name_first: order.customerName.split(' ')[0] || 'Customer',
    name_last: order.customerName.split(' ').slice(1).join(' ') || 'Customer',
    email_address: order.customerEmail,
    m_payment_id: order.id,
    amount: order.total,
    item_name: `${itemName} order ${order.orderNumber}`,
  };

  const signature = payfastSignature(fields, passphrase);
  return {
    ...fields,
    signature,
    ...(sandbox ? { testing: '1' } : {}),
  };
}

export function payfastSignature(data: Record<string, string>, passphrase: string): string {
  const pairs = Object.keys(data)
    .filter((k) => k !== 'signature' && data[k] !== '')
    .sort()
    .map((k) => `${k}=${encodeURIComponent(data[k]).replace(/%20/g, '+')}`);
  let query = pairs.join('&');
  if (passphrase) query += `&passphrase=${encodeURIComponent(passphrase).replace(/%20/g, '+')}`;
  return createHash('md5').update(query).digest('hex');
}
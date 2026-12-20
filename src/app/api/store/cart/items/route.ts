import { NextResponse } from 'next/server';
import {
  addStorefrontCartItem,
  ensureGuestCartToken,
  storefrontCtxFromRequest,
} from '@/lib/server/store-commerce';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { product_id?: string; quantity?: number };
    const productId = body.product_id || '';
    const quantity = body.quantity ?? 1;
    if (!productId) {
      return NextResponse.json({ error: 'product_id required' }, { status: 400 });
    }
    let ctx = storefrontCtxFromRequest(request);
    const guestCartToken = await ensureGuestCartToken(ctx);
    ctx = { ...ctx, guestCartToken };
    const cart = await addStorefrontCartItem(productId, quantity, ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    return storeApiErrorResponse(e, { status: 500, code: 'cart_add_failed', message: 'Add failed' });
  }
}
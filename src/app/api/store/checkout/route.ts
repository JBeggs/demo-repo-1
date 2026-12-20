import { NextResponse } from 'next/server';
import type { CheckoutPayload } from '@/lib/store/cart-types';
import { createOrder, storefrontCtxFromRequest } from '@/lib/server/store-commerce';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CheckoutPayload;
    const ctx = storefrontCtxFromRequest(request);
    const result = await createOrder(body, {
      accessToken: ctx.accessToken,
      guestCartToken: ctx.guestCartToken,
    });
    return NextResponse.json(result);
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'checkout_failed',
      message: 'Checkout failed',
    });
  }
}
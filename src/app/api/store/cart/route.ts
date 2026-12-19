import { NextResponse } from 'next/server';
import type { CartLine } from '@/lib/store/cart-types';
import {
  clearStorefrontCart,
  ensureGuestCartToken,
  readCart,
  storefrontCtxFromRequest,
  writeCartLines,
} from '@/lib/server/store-commerce';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function GET(request: Request) {
  try {
    const ctx = storefrontCtxFromRequest(request);
    const cart = await readCart(ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    return storeApiErrorResponse(e, { status: 500, code: 'cart_error', message: 'Cart error' });
  }
}

/** Bulk replace (legacy QA); production cart uses item routes. */
export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { lines?: CartLine[] };
    const lines = Array.isArray(body.lines) ? body.lines : [];
    const ctx = storefrontCtxFromRequest(request);
    const cart = await writeCartLines(lines, ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    return storeApiErrorResponse(e, { status: 500, code: 'cart_error', message: 'Cart error' });
  }
}

export async function DELETE(request: Request) {
  try {
    let ctx = storefrontCtxFromRequest(request);
    ctx = { ...ctx, guestCartToken: await ensureGuestCartToken(ctx) };
    const cart = await clearStorefrontCart(ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    return storeApiErrorResponse(e, { status: 500, code: 'cart_error', message: 'Cart error' });
  }
}
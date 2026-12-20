import { NextResponse } from 'next/server';
import {
  ensureGuestCartToken,
  removeStorefrontCartItem,
  storefrontCtxFromRequest,
  updateStorefrontCartItem,
} from '@/lib/server/store-commerce';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const { productId } = await params;
    const body = (await request.json()) as { quantity?: number };
    const quantity = body.quantity ?? 1;
    let ctx = storefrontCtxFromRequest(request);
    ctx = { ...ctx, guestCartToken: await ensureGuestCartToken(ctx) };
    const cart = await updateStorefrontCartItem(productId, quantity, ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'cart_update_failed',
      message: 'Update failed',
    });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const { productId } = await params;
    let ctx = storefrontCtxFromRequest(request);
    ctx = { ...ctx, guestCartToken: await ensureGuestCartToken(ctx) };
    const cart = await removeStorefrontCartItem(productId, ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'cart_remove_failed',
      message: 'Remove failed',
    });
  }
}
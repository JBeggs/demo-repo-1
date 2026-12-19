import { NextResponse } from 'next/server';
import { createGuestCartSession, storefrontCtxFromRequest } from '@/lib/server/store-commerce';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function POST(request: Request) {
  try {
    const ctx = storefrontCtxFromRequest(request);
    const guest_cart_token = await createGuestCartSession(ctx);
    return NextResponse.json({ guest_cart_token }, { status: 201 });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'cart_session_failed',
      message: 'Session failed',
    });
  }
}
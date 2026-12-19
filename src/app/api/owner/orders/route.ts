import { NextResponse } from 'next/server';
import { listOwnerOrders } from '@/lib/server/store-commerce';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';

export async function GET(request: Request) {
  const auth = request.headers.get('authorization');
  const companyId = request.headers.get('x-company-id');
  if (!auth || !companyId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const token = auth.replace(/^Bearer\s+/i, '');
  try {
    const orders = await listOwnerOrders(token, companyId);
    return NextResponse.json({ orders });
  } catch (e) {
    return ownerRouteErrorResponse(e, {
      status: 500,
      code: 'owner_orders_failed',
      userMessage: 'Failed to load orders',
    });
  }
}
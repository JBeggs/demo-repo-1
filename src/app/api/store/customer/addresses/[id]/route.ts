import { NextResponse } from 'next/server';
import { deleteCustomerAddress, updateCustomerAddress } from '@/lib/server/customer-profile-api';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

function tokenFrom(request: Request) {
  const auth = request.headers.get('authorization') || '';
  return auth.replace(/^Bearer\s+/i, '').trim();
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    const body = await request.json();
    const address = await updateCustomerAddress(accessToken, id, body);
    return NextResponse.json({ address });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'customer_address_update_failed',
      message: 'Address update failed',
    });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    await deleteCustomerAddress(accessToken, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'customer_address_delete_failed',
      message: 'Address delete failed',
    });
  }
}
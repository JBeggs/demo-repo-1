import { NextResponse } from 'next/server';
import {
  createCustomerAddress,
  listCustomerAddresses,
} from '@/lib/server/customer-profile-api';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

function tokenFrom(request: Request) {
  const auth = request.headers.get('authorization') || '';
  return auth.replace(/^Bearer\s+/i, '').trim();
}

export async function GET(request: Request) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const addresses = await listCustomerAddresses(accessToken);
    return NextResponse.json({ addresses });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'customer_addresses_load_failed',
      message: 'Addresses load failed',
    });
  }
}

export async function POST(request: Request) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const address = await createCustomerAddress(accessToken, body);
    return NextResponse.json({ address }, { status: 201 });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'customer_address_save_failed',
      message: 'Address save failed',
    });
  }
}
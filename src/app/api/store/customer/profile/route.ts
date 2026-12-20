import { NextResponse } from 'next/server';
import { getCustomerProfile, patchCustomerProfile } from '@/lib/server/customer-profile-api';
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
    const profile = await getCustomerProfile(accessToken);
    return NextResponse.json({ profile });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'customer_profile_load_failed',
      message: 'Profile load failed',
    });
  }
}

export async function PATCH(request: Request) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const profile = await patchCustomerProfile(accessToken, body);
    return NextResponse.json({ profile });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 500,
      code: 'customer_profile_update_failed',
      message: 'Profile update failed',
    });
  }
}
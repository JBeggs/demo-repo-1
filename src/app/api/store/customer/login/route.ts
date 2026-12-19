import { NextResponse } from 'next/server';
import { customerLogin } from '@/lib/server/customer-store-auth';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body.email || !body.password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }
    const session = await customerLogin({ email: body.email, password: body.password });
    return NextResponse.json(session);
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 401,
      code: 'customer_login_failed',
      message: 'Login failed',
    });
  }
}
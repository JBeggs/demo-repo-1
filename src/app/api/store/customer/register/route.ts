import { NextResponse } from 'next/server';
import { customerRegister } from '@/lib/server/customer-store-auth';
import { storeApiErrorResponse } from '@/lib/server/api-route-error-response';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      firstName?: string;
      lastName?: string;
      phone?: string;
    };
    if (!body.email || !body.password || !body.firstName || !body.lastName || !body.phone) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }
    if (body.password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
    }
    const session = await customerRegister({
      email: body.email,
      password: body.password,
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone,
    });
    return NextResponse.json(session, { status: 201 });
  } catch (e) {
    return storeApiErrorResponse(e, {
      status: 400,
      code: 'customer_register_failed',
      message: 'Registration failed',
    });
  }
}
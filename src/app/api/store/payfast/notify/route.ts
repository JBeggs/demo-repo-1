import { NextResponse } from 'next/server';
import { payfastSignature } from '@/lib/server/store-commerce';
import { mockApiEnabled, mockBackend } from '@/lib/server/mock-backend';

export async function POST(request: Request) {
  const text = await request.text();
  const params = new URLSearchParams(text);
  const fields: Record<string, string> = {};
  params.forEach((value, key) => {
    fields[key] = value;
  });

  const passphrase = process.env.PAYFAST_PASSPHRASE || '';
  const expected = payfastSignature(fields, passphrase);
  if (!mockApiEnabled() && fields.signature !== expected) {
    return new NextResponse('Invalid signature', { status: 400 });
  }

  const paymentStatus = fields.payment_status;
  const orderId = fields.m_payment_id;
  if (paymentStatus === 'COMPLETE' && orderId) {
    if (mockApiEnabled()) {
      mockBackend.storeMarkOrderPaid(orderId);
    }
    // Production: forward to 3pillars PayFast ITN endpoint when implemented — see docs/BACKEND_COMMERCE.md
  }

  return new NextResponse('OK', { status: 200 });
}
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildOrderEnquiryMessage,
  mailtoOrderHref,
  whatsappOrderHref,
} from './order-enquiry-message';

describe('order enquiry message', () => {
  it('lists items, totals, and customer details', () => {
    const body = buildOrderEnquiryMessage({
      lines: [
        {
          productId: '1',
          slug: 'mug',
          name: 'Mug',
          price: '120.00',
          quantity: 2,
        },
      ],
      customer: {
        firstName: 'Sam',
        lastName: 'Owner',
        email: 'sam@example.com',
        phone: '0825551234',
      },
      subtotal: '240.00',
      shipping: '60.00',
      total: '300.00',
      notes: 'Gift wrap please',
      deliveryMethod: 'standard',
    });
    assert.match(body, /Mug × 2/);
    assert.match(body, /Total: 300.00/);
    assert.match(body, /Phone: 0825551234/);
    assert.match(body, /Gift wrap/);
  });

  it('builds wa.me and mailto links', () => {
    const msg = 'test order';
    assert.ok(whatsappOrderHref('082 555 1234', msg)?.includes('wa.me/'));
    assert.match(mailtoOrderHref('shop@test.co.za', msg), /^mailto:shop@test.co.za/);
  });
});
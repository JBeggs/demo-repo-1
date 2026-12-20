'use client';

import Link from 'next/link';
import type { CartLine } from '@/lib/store/cart-types';
import {
  buildOrderEnquiryMessage,
  mailtoOrderHref,
  whatsappOrderHref,
} from '@/lib/store/order-enquiry-message';
import { formatCurrency } from '@/lib/utils';
import { sfString } from '@/lib/i18n/storefront-ui';
import { useStorefrontLang } from '@/lib/i18n/storefront-lang-context';

type CustomerFields = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
};

export function EnquiryOrderActions({
  lines,
  subtotal,
  shipping,
  total,
  customer,
  notes,
  deliveryMethod,
  contactPhone,
  contactEmail,
}: {
  lines: CartLine[];
  subtotal: string;
  shipping: string;
  total: string;
  customer: CustomerFields;
  notes?: string;
  deliveryMethod: 'standard' | 'collect';
  contactPhone?: string | null;
  contactEmail?: string | null;
}) {
  const lang = useStorefrontLang();
  const message = buildOrderEnquiryMessage({
    lines,
    customer,
    subtotal,
    shipping: formatCurrency(shipping),
    total: formatCurrency(total),
    notes,
    deliveryMethod,
  });
  const wa = contactPhone ? whatsappOrderHref(contactPhone, message) : null;
  const mail = contactEmail ? mailtoOrderHref(contactEmail, message) : null;

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--muted)]">{sfString(lang, 'enquiryNoOnlinePayment')}</p>
      {wa ? (
        <a
          href={wa}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center rounded-md px-4 py-2.5 text-sm font-medium text-white"
          style={{ backgroundColor: '#25D366' }} // ui-styling-allow WhatsApp brand green
        >
          {sfString(lang, 'sendOrderViaWhatsApp')}
        </a>
      ) : (
        <p className="text-xs text-[var(--muted)]">{sfString(lang, 'whatsAppUnavailableHint')}</p>
      )}
      {mail ? (
        <a
          href={mail}
          className="flex w-full items-center justify-center rounded-md border border-[var(--border)] px-4 py-2.5 text-sm font-medium"
        >
          {sfString(lang, 'sendOrderViaEmail')}
        </a>
      ) : (
        <Link
          href="/contact"
          className="flex w-full items-center justify-center rounded-md border border-[var(--border)] px-4 py-2.5 text-sm font-medium"
        >
          {sfString(lang, 'contactTheShop')}
        </Link>
      )}
    </div>
  );
}
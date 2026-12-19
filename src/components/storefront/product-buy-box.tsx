'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Loader2, Mail, MessageCircle } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import type { Product } from '@/lib/types';
import { useCart } from '@/components/cart/cart-provider';
import { useCartToast } from '@/components/cart/cart-toast-provider';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { primaryProductListImage } from '@/lib/products/product-gallery-urls';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import { resolveCommerceForSite } from '@/lib/commerce/resolve-storefront';
import { effectiveStorefrontCommerce } from '@/lib/commerce/storefront-commerce-effective';
import { storefrontCartEnabled } from '@/lib/store/storefront-cart-policy';
import { trustNotesForSite } from '@/lib/storefront/storefront-settings';
import { mailtoOrderHref, whatsappOrderHref } from '@/lib/store/order-enquiry-message';
import { ProductCard } from '@/components/storefront/product-card';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
export function ProductBuyBox({
  product,
  config,
  relatedProducts,
}: {
  product: Product;
  config: SiteConfig;
  relatedProducts: Product[];
}) {
  const lang = storefrontLang(config);
  const brandColor = config.brandColor || '#3B82F6';
  const commerce = effectiveStorefrontCommerce(resolveCommerceForSite(config));
  const cartOn = storefrontCartEnabled(commerce);
  const enquiryOn = commerce.whatsappEmailEnquiriesEnabled;
  const trustNotes = trustNotesForSite(config);
  const shippingPage = featureConsentAccepted(config, 'storefront_shipping_page');
  const flatShipping = commerce.flatRateShippingZar;

  const { addLine } = useCart();
  const { notifyAdded } = useCartToast();
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  const inStock = product.in_stock !== false;
  const onSale =
    product.compare_at_price &&
    Number.parseFloat(product.compare_at_price) > Number.parseFloat(product.price);

  const enquiryMessage = sfString(lang, 'productEnquiryMessage', {
    name: product.name,
    price: formatCurrency(product.price),
  });
  const waHref = config.contact.phone ? whatsappOrderHref(config.contact.phone, enquiryMessage) : null;
  const mailHref = config.contact.email
    ? mailtoOrderHref(config.contact.email, enquiryMessage)
    : null;

  async function addToCart() {
    setAdding(true);
    try {
      await addLine({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: primaryProductListImage(product),
        price: product.price,
        quantity: qty,
      });
      notifyAdded(product.name);
    } finally {
      setAdding(false);
    }
  }

  return (
    <>
      <div className="space-y-5">
        <div>
          {onSale && product.compare_at_price ? (
            <p className="text-sm text-[var(--muted)] line-through">{formatCurrency(product.compare_at_price)}</p>
          ) : null}
          <p className="text-3xl font-bold text-[var(--foreground)]" style={{ color: brandColor }}>
            {formatCurrency(product.price)}
          </p>
        </div>

        <p className="text-sm font-medium text-[var(--foreground)]">
          {inStock ? (
            <span className="text-[var(--accent)]">{sfString(lang, 'inStock')}</span>
          ) : (
            <span className="text-[var(--muted)]">{sfString(lang, 'outOfStock')}</span>
          )}
        </p>

        {cartOn ? (
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-[var(--muted)]">
              {sfString(lang, 'qtyLabel')}
              <input
                type="number"
                min={1}
                max={99}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                className="ml-2 w-16 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
            <Button
              type="button"
              className="min-w-[10rem] flex-1 sm:flex-none"
              style={{ backgroundColor: brandColor }}
              disabled={!inStock || adding}
              isLoading={adding}
              onClick={() => void addToCart()}
            >
              {sfString(lang, 'addToCart')}
            </Button>
          </div>
        ) : enquiryOn ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                style={{ backgroundColor: brandColor }}
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                {sfString(lang, 'orderOnWhatsApp')}
              </a>
            ) : null}
            {mailHref ? (
              <a
                href={mailHref}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                <Mail className="h-4 w-4" aria-hidden />
                {sfString(lang, 'emailEnquiry')}
              </a>
            ) : null}
            {!waHref && !mailHref ? (
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] px-4 py-3 text-sm font-semibold text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                {sfString(lang, 'contactUsToOrder')}
              </Link>
            ) : null}
          </div>
        ) : (
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] px-4 py-3 text-sm font-semibold text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            {sfString(lang, 'contactUsToOrder')}
          </Link>
        )}

        {trustNotes.length > 0 ? (
          <ul className="space-y-1 text-sm text-[var(--muted)]">
            {trustNotes.map((note) => (
              <li key={note}>• {note}</li>
            ))}
          </ul>
        ) : null}

        <ProductDetailAccordion
          lang={lang}
          description={product.description}
          shippingPage={shippingPage}
          flatShipping={flatShipping}
          collectionEnabled={commerce.collectionEnabled}
        />
      </div>

      {cartOn && inStock ? (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg md:hidden">
          <StickyMobileBuyBar
            lang={lang}
            price={product.price}
            brandColor={brandColor}
            adding={adding}
            onAdd={() => void addToCart()}
          />
        </div>
      ) : null}

      {relatedProducts.length > 0 ? (
        <section className="mt-16 border-t border-[var(--border)] pt-10">
          <h2 className="text-xl font-bold text-[var(--foreground)]">{sfString(lang, 'youMayAlsoLike')}</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} brandColor={brandColor} cartEnabled={cartOn} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

function ProductDetailAccordion({
  lang,
  description,
  shippingPage,
  flatShipping,
  collectionEnabled,
}: {
  lang: ReturnType<typeof storefrontLang>;
  description?: string;
  shippingPage: boolean;
  flatShipping: number;
  collectionEnabled: boolean;
}) {
  return (
    <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
      <details className="group p-4" open>
        <summary className="cursor-pointer list-none font-semibold text-[var(--foreground)] marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]">
          {sfString(lang, 'productDetails')}
        </summary>
        <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--muted)]">
          {description?.trim() || sfString(lang, 'noAdditionalDetails')}
        </p>
      </details>
      {(shippingPage || flatShipping > 0 || collectionEnabled) && (
        <details className="group p-4">
          <summary className="cursor-pointer list-none font-semibold text-[var(--foreground)] marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]">
            {sfString(lang, 'shippingDelivery')}
          </summary>
          <ul className="mt-3 space-y-1 text-sm text-[var(--muted)]">
            {flatShipping > 0 ? (
              <li>
                {sfString(lang, 'flatRateShippingLine', {
                  amount: formatCurrency(String(flatShipping)),
                })}
              </li>
            ) : (
              <li>{sfString(lang, 'shippingRatesAtCheckout')}</li>
            )}
            {collectionEnabled ? <li>{sfString(lang, 'collectionAtCheckout')}</li> : null}
            {shippingPage ? (
              <li>
                <Link href="/shipping" className="inline-flex min-h-6 items-center text-[var(--accent)] underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]">
                  {sfString(lang, 'fullShippingPolicy')}
                </Link>
              </li>
            ) : null}
          </ul>
        </details>
      )}
    </div>
  );
}

function StickyMobileBuyBar({
  lang,
  price,
  brandColor,
  adding,
  onAdd,
}: {
  lang: ReturnType<typeof storefrontLang>;
  price: string;
  brandColor: string;
  adding: boolean;
  onAdd: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
      <span className="text-lg font-bold text-[var(--foreground)]">{formatCurrency(price)}</span>
      <Button
        type="button"
        className="flex-1"
        style={{ backgroundColor: brandColor }}
        disabled={adding}
        isLoading={adding}
        onClick={onAdd}
      >
        {sfString(lang, 'addToCart')}
      </Button>
    </div>
  );
}
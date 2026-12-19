import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSiteConfig } from '@/lib/site-config';
import {
  defaultProductSeoDescription,
  ownerSeoPagesForConfig,
  productHasCustomSeoOverride,
  productIncludedInSitemap,
  resolveProductSeo,
  resolveStaticPageSeo,
  defaultDescriptionForPage,
  sitemapPathsForConfig,
} from './page-seo';
import { buildStorefrontMetadata } from './page-seo';

describe('page seo', () => {
  const base = buildSiteConfig({
    company: { id: 'c', slug: 's', name: 'Bakery Co', email: 'a@b.c' },
    layout: 'modern',
    brandColor: '#2563EB',
    productRefs: [],
    featureConsent: {
      storefront_contact_form: true,
      storefront_faq_page: true,
      storefront_about_page: true,
      storefront_shipping_page: false,
    },
  });

  it('lists enabled owner tabs from feature consent', () => {
    const pages = ownerSeoPagesForConfig(base);
    assert.ok(pages.includes('home'));
    assert.ok(pages.includes('shop'));
    assert.ok(pages.includes('contact'));
    assert.ok(pages.includes('faq'));
    assert.ok(pages.includes('defaults'));
    assert.ok(!pages.includes('shipping'));
  });

  it('always includes contact and shop in owner SEO when the routes exist in nav', () => {
    const withoutContactForm = buildSiteConfig({
      company: { id: 'c', slug: 's', name: 'Bakery Co', email: 'a@b.c' },
      layout: 'modern',
      brandColor: '#2563EB',
      productRefs: [],
      featureConsent: {
        storefront_contact_form: false,
        storefront_faq_page: false,
        storefront_about_page: false,
      },
    });
    const pages = ownerSeoPagesForConfig(withoutContactForm);
    assert.ok(pages.includes('contact'));
    assert.ok(pages.includes('shop'));
    assert.ok(!pages.includes('about'));
    assert.ok(!pages.includes('faq'));
    const paths = sitemapPathsForConfig(withoutContactForm);
    assert.ok(paths.includes('/contact'));
    assert.ok(paths.includes('/shop'));
    assert.ok(!paths.includes('/faq'));
  });

  it('includes contact on news sites', () => {
    const news = buildSiteConfig({
      company: { id: 'c', slug: 'news', name: 'Local News', email: 'a@b.c' },
      layout: 'modern',
      brandColor: '#2563EB',
      productRefs: [],
      siteMode: 'news',
    });
    const pages = ownerSeoPagesForConfig(news);
    assert.ok(pages.includes('contact'));
    assert.ok(pages.includes('blog'));
    assert.ok(!pages.includes('shop'));
    assert.ok(sitemapPathsForConfig(news).includes('/contact'));
  });

  it('resolves per-page overlay with legacy home fallback', () => {
    const withOverlay = {
      ...base,
      seo: { siteTitle: 'Legacy title', metaDescription: 'Legacy desc' },
      pageSeo: {
        shop: { title: 'Shop title', metaDescription: 'Shop desc' },
      },
    };
    const home = resolveStaticPageSeo(withOverlay, 'home', '/');
    assert.equal(home.title, 'Legacy title');
    const shop = resolveStaticPageSeo(withOverlay, 'shop', '/shop');
    assert.equal(shop.title, 'Shop title');
  });

  it('applies product title template', () => {
    const seo = resolveProductSeo(
      { ...base, catalogSeo: { productTitleTemplate: '{name} — {business}' } },
      { id: 'p1', name: 'Sourdough', description: 'Fresh loaf' }
    );
    assert.equal(seo.title, 'Sourdough — Bakery Co');
  });

  it('prefers per-product overlay over catalog templates', () => {
    const seo = resolveProductSeo(
      {
        ...base,
        catalogSeo: { productTitleTemplate: '{name} | {business}' },
        productSeo: {
          p1: { title: 'Custom title', description: 'Custom desc', ogImage: '/og.png' },
        },
      },
      { id: 'p1', name: 'Sourdough', description: 'Fresh', image: '/main.png' }
    );
    assert.equal(seo.title, 'Custom title');
    assert.equal(seo.description, 'Custom desc');
    assert.equal(seo.ogImage, '/og.png');
    assert.equal(seo.noIndex, false);
  });

  it('falls back to name from business when template description is empty', () => {
    const seo = resolveProductSeo(
      {
        ...base,
        catalogSeo: { productDescriptionTemplate: '{description}' },
      },
      { id: 'p2', name: 'Honey jar', description: '', price: '120' }
    );
    assert.match(seo.description, /Honey jar from Bakery Co/);
    assert.match(seo.description, /R/);
  });

  it('uses defaultProductSeoDescription helper', () => {
    const text = defaultProductSeoDescription(base, { name: 'Roll', price: '15' });
    assert.match(text, /Roll from Bakery Co/);
  });

  it('detects custom product SEO overrides', () => {
    assert.equal(productHasCustomSeoOverride(undefined), false);
    assert.equal(productHasCustomSeoOverride({ title: '  ' }), false);
    assert.equal(productHasCustomSeoOverride({ noIndex: true }), true);
  });

  it('excludes noindex products from sitemap helper', () => {
    const product = { id: 'p3', name: 'Secret', price: '10' };
    const withNoIndex = {
      ...base,
      productSeo: { p3: { noIndex: true } },
    };
    assert.equal(productIncludedInSitemap(withNoIndex, product), false);
    assert.equal(productIncludedInSitemap(base, product), true);
  });

  it('sets noindex in resolved product seo', () => {
    const seo = resolveProductSeo(
      { ...base, productSeo: { p4: { noIndex: true } } },
      { id: 'p4', name: 'Hidden' }
    );
    assert.equal(seo.noIndex, true);
    const meta = buildStorefrontMetadata({
      config: base,
      pathname: '/shop/hidden',
      title: seo.title,
      description: seo.description,
      noIndex: seo.noIndex,
    });
    assert.equal(meta.robots?.index, false);
  });

  it('builds metadata with canonical and open graph', () => {
    const meta = buildStorefrontMetadata({
      config: base,
      pathname: '/about',
      title: 'About',
      description: 'Our story',
      ogImage: '/images/brand/logo.png',
    });
    assert.equal(meta.alternates?.canonical, 'http://localhost:3000/about');
    assert.ok(meta.openGraph?.images?.length);
  });

  it('omits disabled policy routes from sitemap', () => {
    const paths = sitemapPathsForConfig(base);
    assert.ok(paths.includes('/'));
    assert.ok(paths.includes('/contact'));
    assert.ok(!paths.includes('/shipping'));
  });

  it('policy page fallback description uses the localized page label, not the route id', () => {
    const xh = { ...base, preferredLanguage: 'xh' };
    for (const id of ['faq', 'shipping', 'returns', 'terms', 'privacy'] as const) {
      const d = defaultDescriptionForPage(xh, id);
      assert.ok(!new RegExp(`— ${id}$`).test(d), `${id}: ${d}`);
      assert.ok(d.startsWith('Bakery Co'), d);
    }
    assert.equal(defaultDescriptionForPage(xh, 'shipping'), 'Bakery Co — Ukuthumela');
  });
});

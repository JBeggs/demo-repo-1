'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  isOwnerSessionExpiredError,
  ownerFetch,
  ownerLoginUrlWithNext,
} from '@/lib/owner/owner-fetch';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { ContactLead, StoreOrder } from '@/lib/store/cart-types';
import {
  applyFeatureConsentBulk,
  applyFeatureConsentBulkForPlan,
  FEATURE_CONSENT_UPGRADE_HREF,
  featureCatalogByPlanSections,
  FEATURE_CONSENT_COMMERCE_ONLY_LOCKED_COPY,
  FEATURE_CONSENT_NEWS_ONLY_LOCKED_COPY,
  FEATURE_CONSENT_NEWS_SECTION_COMMERCE_COPY,
  featureConsentNewsUpgradeLinkLabel,
  featureConsentOwnerPanelIntro,
  featureConsentPlanSectionHeading,
  featureConsentPlanSectionNeedsUpgrade,
  featureConsentRowCanToggle,
  featureConsentSiteModeLocked,
  type FeatureConsentId,
  type FeatureConsentMap,
  type FeatureConsentMeta,
} from '@/lib/commerce/feature-consent';
import type { AiPlanId } from '@/config/ai-allowances';
import { YOCO_SIGNUP_URL } from '@/lib/commerce/payment-provider-signup';
import { PAYFAST_GATEWAY_ENABLED } from '@/config/billing-checkout';
import { OwnerCustomDomainStatusCard } from '@/components/owner/owner-custom-domain-status';
const ownerJsonHeaders = { 'Content-Type': 'application/json' };

export function OwnerOrdersPanel() {
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void ownerFetch('/api/owner/orders')
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setOrders(d.orders || []);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Orders</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p className="text-sm text-amber-600">{error}</p>}
        {!orders.length && !error && <p className="text-sm text-[var(--muted)]">No orders yet.</p>}
        {orders.map((o) => (
          <div key={o.id} className="rounded-lg border border-[var(--border)] p-3 text-sm">
            <div className="flex justify-between font-medium">
              <span>{o.orderNumber}</span>
              <span>R{o.total}</span>
            </div>
            <p className="text-[var(--muted)]">
              {o.customerName} · {o.paymentMethod} · {o.paymentStatus}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function OwnerLeadsPanel() {
  const [leads, setLeads] = useState<ContactLead[]>([]);

  useEffect(() => {
    void ownerFetch('/api/owner/leads')
      .then((r) => r.json())
      .then((d) => setLeads(d.leads || []));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Leads inbox</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!leads.length && <p className="text-sm text-[var(--muted)]">No leads yet.</p>}
        {leads.map((l) => (
          <div key={l.id} className="rounded-lg border border-[var(--border)] p-3 text-sm">
            <p className="text-xs text-[var(--muted)]">{new Date(l.createdAt).toLocaleString()}</p>
            <ul className="mt-1 space-y-0.5">
              {Object.entries(l.payload).map(([k, v]) => (
                <li key={k}>
                  <span className="font-medium">{k}:</span> {v}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function OwnerSettingsPanel() {
  const [commerce, setCommerce] = useState({
    paymentProviders: ['cash', 'yoco'] as string[],
    flatRateShippingZar: 0,
    collectionEnabled: true,
    courierGuyRates: false,
  });
  const [seo, setSeo] = useState({ siteTitle: '', metaDescription: '', noIndex: false });
  const [analytics, setAnalytics] = useState({
    vercelAnalytics: false,
    googleAnalyticsMeasurementId: '',
  });
  const [integrations, setIntegrations] = useState({
    calcomUrl: '',
    newsletterProvider: 'none',
  });
  const [featureConsent, setFeatureConsent] = useState<FeatureConsentMap>({});
  const [billingPlanId, setBillingPlanId] = useState('free');
  const [siteMode, setSiteMode] = useState<'commerce' | 'news'>('commerce');
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [pendingPayments, setPendingPayments] = useState<
    Array<{ provider: 'yoco' | 'payfast'; signupUrl: string }>
  >([]);

  const load = useCallback(() => {
    setLoadError(null);
    setSessionExpired(false);
    void ownerFetch('/api/owner/settings')
      .then(async (r) => {
        const d = (await r.json()) as Record<string, unknown>;
        if (!r.ok) {
          setLoadError(typeof d.error === 'string' ? d.error : 'Could not load settings.');
          if (r.status === 401) setSessionExpired(true);
          return;
        }
        if (d.commerce && typeof d.commerce === 'object') {
          setCommerce((c) => ({ ...c, ...(d.commerce as object) }));
        }
        if (d.seo && typeof d.seo === 'object') {
          setSeo((s) => ({ ...s, ...(d.seo as object) }));
        }
        if (d.analytics && typeof d.analytics === 'object') {
          setAnalytics((a) => ({ ...a, ...(d.analytics as object) }));
        }
        if (d.integrations && typeof d.integrations === 'object') {
          setIntegrations((i) => ({ ...i, ...(d.integrations as object) }));
        }
        if (d.featureConsent && typeof d.featureConsent === 'object') {
          setFeatureConsent(d.featureConsent as FeatureConsentMap);
        }
        if (typeof d.billingPlanId === 'string') setBillingPlanId(d.billingPlanId);
        if (d.siteMode === 'news' || d.siteMode === 'commerce') setSiteMode(d.siteMode);
      })
      .catch((e) => {
        if (isOwnerSessionExpiredError(e)) {
          setSessionExpired(true);
          return;
        }
        setLoadError('Could not load settings.');
      });
  }, []);

  const planId = billingPlanId as AiPlanId;
  const featureSections = featureCatalogByPlanSections(siteMode);
  const currentPlanHeading = featureConsentPlanSectionHeading(planId, siteMode);
  const planLabel = currentPlanHeading.label;

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    void ownerFetch('/api/owner/overview')
      .then((r) => r.json())
      .then((d) => setPendingPayments(d.pendingPaymentSetup || []))
      .catch(() => setPendingPayments([]));
  }, [saved]);

  async function save() {
    setSaveError(null);
    setSessionExpired(false);
    let r: Response;
    try {
      r = await ownerFetch('/api/owner/settings', {
        method: 'PATCH',
        headers: ownerJsonHeaders,
        body: JSON.stringify({ commerce, seo, analytics, integrations, featureConsent }),
      });
    } catch (e) {
      if (isOwnerSessionExpiredError(e)) {
        setSessionExpired(true);
        return;
      }
      throw e;
    }
    const d = (await r.json().catch(() => ({}))) as { error?: string };
    if (!r.ok) {
      setSaveError(typeof d.error === 'string' ? d.error : 'Save failed.');
      if (r.status === 401) setSessionExpired(true);
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const togglePayment = (id: string) => {
    setCommerce((c) => {
      const has = c.paymentProviders.includes(id);
      return {
        ...c,
        paymentProviders: has
          ? c.paymentProviders.filter((p) => p !== id)
          : [...c.paymentProviders, id],
      };
    });
  };

  const toggleFeature = (id: FeatureConsentId, on: boolean) => {
    const meta = featureSections.flatMap((s) => s.features).find((f) => f.id === id);
    if (!meta || !featureConsentRowCanToggle(meta, planId, siteMode)) return;
    setFeatureConsent((prev) => ({ ...prev, [id]: on }));
  };

  const selectAllAvailable = () => {
    setFeatureConsent((prev) =>
      applyFeatureConsentBulk(prev, planId, siteMode, 'select_available')
    );
  };

  const clearAllAvailable = () => {
    setFeatureConsent((prev) => applyFeatureConsentBulk(prev, planId, siteMode, 'clear_available'));
  };

  return (
    <>
      <a
        href="#owner-settings-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--foreground)] focus:shadow focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--accent)]"
      >
        Skip to settings
      </a>
      <div id="owner-settings-main" tabIndex={-1} className="space-y-6 outline-none">
      {sessionExpired ? (
        <p
          role="alert"
          className="rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-50"
        >
          Your session expired — sign in again.{' '}
          <Link
            href={ownerLoginUrlWithNext()}
            className="font-medium text-[var(--accent)] underline underline-offset-2"
          >
            Sign in
          </Link>
        </p>
      ) : null}
      {loadError || saveError ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {saveError ?? loadError}
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Feature choices</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <p className="text-[var(--muted)]">{featureConsentOwnerPanelIntro(planLabel)}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={selectAllAvailable}>
              Select all available
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={clearAllAvailable}>
              Clear all
            </Button>
          </div>
          {featureSections.map((section) => {
            const heading = featureConsentPlanSectionHeading(section.plan, siteMode);
            const sectionLabel = heading.label;
            const needsUpgrade = featureConsentPlanSectionNeedsUpgrade(section.plan, planId);
            const sectionHasToggles = section.features.some((f) =>
              featureConsentRowCanToggle(f, planId, siteMode)
            );
            const newsSectionOnCommerce = section.plan === 'news' && siteMode !== 'news';
            return (
              <section key={section.plan} className="space-y-2 border-t border-[var(--border)] pt-4 first:border-t-0 first:pt-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-sm font-semibold text-[var(--foreground)]">
                      {sectionLabel}
                      {heading.priceConfigured ? `: ${heading.priceFormatted}` : null}
                    </h3>
                    {heading.keyLimitSummary ? (
                      <p className="text-xs text-[var(--muted)]">{heading.keyLimitSummary}</p>
                    ) : null}
                    {!heading.priceConfigured ? (
                      <p className="text-xs text-amber-700 dark:text-amber-400">
                        Plan price not defined in config for &quot;{section.plan}&quot;.
                      </p>
                    ) : null}
                  </div>
                  {sectionHasToggles ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-xs"
                        onClick={() =>
                          setFeatureConsent((prev) =>
                            applyFeatureConsentBulkForPlan(
                              prev,
                              planId,
                              siteMode,
                              section.plan,
                              'select_available'
                            )
                          )
                        }
                      >
                        Select all
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-xs"
                        onClick={() =>
                          setFeatureConsent((prev) =>
                            applyFeatureConsentBulkForPlan(
                              prev,
                              planId,
                              siteMode,
                              section.plan,
                              'clear_available'
                            )
                          )
                        }
                      >
                        Clear
                      </Button>
                    </div>
                  ) : null}
                </div>
                {newsSectionOnCommerce ? (
                  <p className="text-xs leading-relaxed text-[var(--muted)]">
                    {FEATURE_CONSENT_NEWS_SECTION_COMMERCE_COPY}{' '}
                    <Link
                      href={FEATURE_CONSENT_UPGRADE_HREF}
                      className="font-medium text-[var(--accent)] underline underline-offset-2"
                    >
                      {featureConsentNewsUpgradeLinkLabel()}
                    </Link>
                  </p>
                ) : null}
                {needsUpgrade && !newsSectionOnCommerce ? (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Upgrade to {sectionLabel} or higher to turn on these features.{' '}
                    <Link
                      href={FEATURE_CONSENT_UPGRADE_HREF}
                      className="font-medium text-[var(--accent)] underline underline-offset-2"
                    >
                      Upgrade
                    </Link>
                  </p>
                ) : null}
                <ul className="space-y-3">
                  {section.features.map((f) => (
                    <FeatureConsentRow
                      key={f.id}
                      meta={f}
                      siteMode={siteMode}
                      canToggle={featureConsentRowCanToggle(f, planId, siteMode)}
                      checked={featureConsent[f.id] === true}
                      onToggle={(on) => toggleFeature(f.id, on)}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </CardContent>
      </Card>

      {featureConsent.custom_domain ? <OwnerCustomDomainStatusCard /> : null}

      <Card id="owner-settings-commerce">
        <CardHeader>
          <CardTitle>Commerce & payments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-[var(--muted)]">
            Payment API keys live in server env or 3pillars integration settings — choose which
            methods customers see here.
          </p>
          <p className="rounded-lg border border-[var(--border)] bg-[var(--accent-soft)]/40 px-3 py-2 text-[var(--foreground)]">
            <span className="font-medium">Before payments work:</span> create and verify your own{' '}
            <a
              href={YOCO_SIGNUP_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--accent)] underline"
            >
              Yoco
            </a>{' '}
            merchant account, then add its keys here or ask our team to connect them. Until keys are
            set, customers use WhatsApp or email checkout.
          </p>
          {pendingPayments.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-2 text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-50">
              {pendingPayments
                .filter((row) => PAYFAST_GATEWAY_ENABLED || row.provider !== 'payfast')
                .map((row) => (
                <li key={row.provider}>
                  <a
                    href={row.signupUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium underline underline-offset-2"
                  >
                    Finish setting up {row.provider === 'yoco' ? 'Yoco' : 'PayFast'}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {(PAYFAST_GATEWAY_ENABLED
            ? (['cash', 'yoco', 'payfast'] as const)
            : (['cash', 'yoco'] as const)
          ).map((p) => (
            <label key={p} className="flex items-center gap-2 capitalize">
              <input
                type="checkbox"
                checked={commerce.paymentProviders.includes(p)}
                onChange={() => togglePayment(p)}
              />
              {p}
            </label>
          ))}
          <label className="block">
            Flat-rate shipping (ZAR)
            <Input
              type="number"
              min={0}
              className="mt-1"
              value={commerce.flatRateShippingZar}
              onChange={(e) =>
                setCommerce((c) => ({ ...c, flatRateShippingZar: Number(e.target.value) }))
              }
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={commerce.collectionEnabled}
              onChange={(e) =>
                setCommerce((c) => ({ ...c, collectionEnabled: e.target.checked }))
              }
            />
            Collection at checkout
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={commerce.courierGuyRates}
              onChange={(e) =>
                setCommerce((c) => ({ ...c, courierGuyRates: e.target.checked }))
              }
            />
            Courier Guy live rates (backend)
          </label>
        </CardContent>
      </Card>

      <p className="text-sm text-[var(--muted)]">
        Per-page titles, descriptions, and previews are under{' '}
        <Link href="/owner?tab=seo" className="font-medium text-[var(--accent)] underline">
          SEO
        </Link>{' '}
        in the menu.
      </p>

      <Card id="owner-settings-integrations">
        <CardHeader>
          <CardTitle>Integrations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <label className="block">
            Cal.com booking link
            <Input
              className="mt-1"
              placeholder="https://cal.com/your-link"
              value={integrations.calcomUrl}
              onChange={(e) =>
                setIntegrations((i) => ({ ...i, calcomUrl: e.target.value }))
              }
            />
          </label>
          <label className="block">
            Newsletter provider
            <select
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
              value={integrations.newsletterProvider}
              onChange={(e) =>
                setIntegrations((i) => ({ ...i, newsletterProvider: e.target.value }))
              }
            >
              <option value="none">Disabled</option>
              <option value="backend">3pillars backend (when available)</option>
            </select>
          </label>
        </CardContent>
      </Card>

      <Card id="owner-settings-analytics">
        <CardHeader>
          <CardTitle>Analytics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <Input
              label="Google Analytics measurement ID"
              placeholder="G-XXXXXXXXXX"
              value={analytics.googleAnalyticsMeasurementId || ''}
              onChange={(e) =>
                setAnalytics((a) => ({
                  ...a,
                  googleAnalyticsMeasurementId: e.target.value.toUpperCase(),
                }))
              }
            />
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs text-[var(--muted)]">
              <li>Go to analytics.google.com and sign in with a Google account.</li>
              <li>Create an account and a property for your business.</li>
              <li>Choose Web, enter your site&apos;s address, and create the stream.</li>
              <li>
                Copy the Measurement ID (starts with G-) and paste it here. Visits start showing in
                Google Analytics within a day.
              </li>
            </ol>
          </div>
          <label className="flex items-center gap-2 text-[var(--foreground)]">
            <input
              type="checkbox"
              checked={analytics.vercelAnalytics}
              onChange={(e) =>
                setAnalytics((a) => ({ ...a, vercelAnalytics: e.target.checked }))
              }
            />
            Vercel Analytics snippet
          </label>
        </CardContent>
      </Card>

      <Button onClick={() => void save()}>{saved ? 'Saved' : 'Save settings'}</Button>
    </div>
    </>
  );
}

function FeatureConsentRow({
  meta,
  siteMode,
  canToggle,
  checked,
  onToggle,
}: {
  meta: FeatureConsentMeta;
  siteMode: 'commerce' | 'news';
  canToggle: boolean;
  checked: boolean;
  onToggle: (on: boolean) => void;
}) {
  const inputId = `owner-feature-${meta.id}`;
  const hint = meta.setupHint;
  const siteModeLocked = featureConsentSiteModeLocked(meta, siteMode);
  return (
    <li>
      <label
        htmlFor={inputId}
        className={`flex items-start gap-2 rounded-lg border border-transparent px-1 py-0.5 ${
          canToggle ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
        }`}
      >
        <input
          id={inputId}
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
          disabled={!canToggle}
          checked={canToggle && checked}
          onChange={(e) => {
            if (canToggle) onToggle(e.target.checked);
          }}
        />
        <span className="min-w-0 space-y-1">
          <span className="block font-medium text-[var(--foreground)]">{meta.label}</span>
          <span className="block text-xs leading-relaxed text-[var(--muted)]">{meta.description}</span>
        </span>
      </label>
      {hint ? (
        <p className="ml-6 mt-1 text-xs leading-relaxed text-[var(--muted)]">
          {hint.text}{' '}
          {hint.ownerHref ? (
            <Link
              href={hint.ownerHref}
              className="font-medium text-[var(--accent)] underline underline-offset-2"
            >
              {hint.ownerLinkLabel ?? 'Open settings'}
            </Link>
          ) : null}
        </p>
      ) : null}
      {siteModeLocked ? (
        <p className="ml-6 mt-1 text-xs leading-relaxed text-[var(--muted)]">
          {meta.newsOnly ? (
            <>
              {FEATURE_CONSENT_NEWS_ONLY_LOCKED_COPY}{' '}
              <Link
                href={FEATURE_CONSENT_UPGRADE_HREF}
                className="font-medium text-[var(--accent)] underline underline-offset-2"
              >
                {featureConsentNewsUpgradeLinkLabel()}
              </Link>
            </>
          ) : (
            FEATURE_CONSENT_COMMERCE_ONLY_LOCKED_COPY
          )}
        </p>
      ) : null}
    </li>
  );
}

export function OwnerStatsCard() {
  const [stats, setStats] = useState<{
    orders7d: number;
    leads7d: number;
    gaMeasurementId?: string | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void ownerFetch('/api/owner/stats')
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Stats unavailable');
        setStats(data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Stats unavailable'));
  }, []);

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Stats (7 days)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!stats) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Stats (7 days)</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-3 text-sm">
        <div className="min-w-0 text-center sm:text-left">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Visits</p>
          {stats.gaMeasurementId ? (
            <a
              href="https://analytics.google.com/"
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-sm font-medium text-[var(--accent)] underline"
            >
              View visits in Google Analytics
            </a>
          ) : (
            <Link
              href="/owner?tab=settings"
              className="mt-1 inline-block text-sm font-medium text-[var(--accent)] underline"
            >
              Add your Google Analytics ID in Settings
            </Link>
          )}
        </div>
        <div className="text-center">
          <p className="text-2xl font-semibold text-[var(--foreground)]">{stats.orders7d}</p>
          <p className="text-[var(--muted)]">Orders</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-semibold text-[var(--foreground)]">{stats.leads7d}</p>
          <p className="text-[var(--muted)]">Leads</p>
        </div>
      </CardContent>
    </Card>
  );
}
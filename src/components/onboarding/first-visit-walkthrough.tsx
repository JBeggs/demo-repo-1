'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Camera,
  CalendarClock,
  ClipboardCheck,
  CreditCard,
  Globe,
  KeyRound,
  LayoutDashboard,
  MessageCircle,
  Newspaper,
  Package,
  PenLine,
  Rocket,
  Save,
  Sparkles,
  Truck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentTitle } from '@/lib/onboarding/use-document-title';
import { writeWalkthroughLangCookie } from '@/lib/onboarding/walkthrough-lang-cookie';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { wtString, type WalkthroughKey } from '@/lib/i18n/walkthrough-copy';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import { SCRIPTED_CHAT_LANG_CODES, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { planPublicLabelLocalized } from '@/config/plan-display';
import {
  SETUP_FEE_ANNUAL_DISCOUNT_PERCENT,
  SETUP_FEE_ANNUAL_ZAR,
  SETUP_FEE_ZAR,
  type BillingInterval,
} from '@/config/billing-checkout';
import { PlanBillingIntervalToggle } from '@/components/billing/plan-billing-interval-toggle';
import { formatZaCount, formatZarAmount, formatZarMoney } from '@/config/zar-format';
import {
  HOSTING_FEE_ZAR_ANNUAL,
  HOSTING_FEE_ZAR_MONTHLY,
  WALKTHROUGH_PLAN_IDS,
  walkthroughDomainPriceZarPerYear,
  walkthroughBill,
  walkthroughPlanFacts,
  type WalkthroughPlanId,
} from '@/config/walkthrough-pricing';
import type { WalkthroughExit } from '@/lib/onboarding/walkthrough-flag';

/** first-visit: before the wizard; reopen: from the wizard's "How it works"; page: /how-pricing-works. */
export type WalkthroughMode = 'first-visit' | 'reopen' | 'page';

export const WALKTHROUGH_STEPS = ['assistant', 'need', 'pricing', 'launch'] as const;
export type WalkthroughStep = (typeof WALKTHROUGH_STEPS)[number];

const BTN_BASE =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ring-offset)]';
const BTN_PRIMARY = cn(BTN_BASE, 'bg-[var(--accent)] text-white hover:brightness-110 dark:text-[#0f1419]');
const BTN_OUTLINE = cn(
  BTN_BASE,
  'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--ring)] hover:bg-[var(--accent-soft)]'
);
const BTN_QUIET = cn(
  BTN_BASE,
  'px-3 text-[var(--muted)] underline-offset-4 hover:bg-[var(--accent-soft)] hover:text-[var(--foreground)] hover:underline'
);

function previewSlug(name: string, fallback: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 28);
  return slug || fallback;
}

export function FirstVisitWalkthrough({
  mode,
  initialLang,
  initialStep = 'assistant',
  onExit,
  onLangChange,
}: {
  mode: WalkthroughMode;
  initialLang: ScriptedChatLang;
  initialStep?: WalkthroughStep;
  /** Required for first-visit and reopen; page mode links back to "/". */
  onExit?: (exit: WalkthroughExit, lang: ScriptedChatLang) => void;
  /** Called when the visitor picks a language, so it can be remembered. */
  onLangChange?: (lang: ScriptedChatLang) => void;
}) {
  const [lang, setLangState] = useState<ScriptedChatLang>(initialLang);
  const setLang = (next: ScriptedChatLang) => {
    setLangState(next);
    onLangChange?.(next);
  };

  // Tab title follows the walkthrough language.
  useDocumentTitle(wtString(lang, mode === 'page' ? 'pageTitle' : 'regionLabel'));
  useEffect(() => {
    // Keep the cookie mirror in step so the server renders this language's title on the next load.
    writeWalkthroughLangCookie(lang);
  }, [lang]);
  const [stepIndex, setStepIndex] = useState(() => WALKTHROUGH_STEPS.indexOf(initialStep));
  const [plan, setPlan] = useState<WalkthroughPlanId>('free');
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly');
  const [businessName, setBusinessName] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const movedRef = useRef(false);
  const step = WALKTHROUGH_STEPS[stepIndex];
  const total = WALKTHROUGH_STEPS.length;
  const isLast = stepIndex === total - 1;
  const t = (key: WalkthroughKey, params?: Record<string, string | number>) => wtString(lang, key, params);

  useEffect(() => {
    if (!movedRef.current) return;
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [stepIndex]);

  const go = (delta: number) => {
    movedRef.current = true;
    setStepIndex((i) => Math.min(total - 1, Math.max(0, i + delta)));
  };

  const exit = (how: WalkthroughExit) => {
    if (!onExit) throw new Error('FirstVisitWalkthrough: onExit is required outside page mode');
    onExit(how, lang);
  };

  const closeLabel = mode === 'first-visit' ? t('skip') : t('backToBuilder');
  const topClose =
    mode === 'page' ? (
      <Link href="/" className={BTN_QUIET} data-testid="walkthrough-back-to-builder">
        {t('backToBuilder')}
      </Link>
    ) : (
      <button
        type="button"
        className={BTN_QUIET}
        onClick={() => exit('skipped')}
        title={mode === 'first-visit' ? t('skipAria') : undefined}
        data-testid="walkthrough-skip"
      >
        {closeLabel}
      </button>
    );

  const finishControl =
    mode === 'page' ? (
      <Link href="/" className={BTN_PRIMARY} data-testid="walkthrough-finish">
        {t('backToBuilder')}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    ) : (
      <button
        type="button"
        className={BTN_PRIMARY}
        onClick={() => exit('completed')}
        data-testid="walkthrough-finish"
      >
        {mode === 'first-visit' ? t('begin') : t('backToBuilder')}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    );

  return (
    <main
      id="walkthrough-main"
      lang={lang}
      data-testid="first-visit-walkthrough"
      data-mode={mode}
      data-step={step}
      aria-label={t('regionLabel')}
      className="min-h-[100dvh] w-full min-w-0 overflow-x-hidden bg-gradient-to-b from-[var(--surface)]/40 to-[var(--background)] px-3 py-3 sm:px-6 sm:py-8 dark:from-[var(--surface-elevated)]/30"
    >
      <div className="mx-auto w-full min-w-0 max-w-4xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-lg shadow-black/5">
        <header className="flex items-center gap-2 border-b border-[var(--border)] px-3 py-2 sm:px-5 sm:py-3">
          <span className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-[var(--foreground)] sm:text-base">
            <Sparkles className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 sm:h-5 sm:w-5" aria-hidden />
            <span className="truncate">{uiString(lang, 'assistantTitle')}</span>
          </span>
          <ThemeToggle
            compact
            ariaLabelLight={uiString(lang, 'themeToLight')}
            ariaLabelDark={uiString(lang, 'themeToDark')}
          />
          {topClose}
        </header>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--border)] bg-[var(--background)]/40 px-3 py-2 sm:px-5">
          <span id="walkthrough-lang-label" className="text-xs font-medium text-[var(--muted)]">
            {t('languageLabel')}
          </span>
          <div role="group" aria-labelledby="walkthrough-lang-label" className="flex min-w-0 flex-wrap gap-1.5">
            {SCRIPTED_CHAT_LANG_CODES.map((code) => {
              const label = LANGUAGE_OPTIONS.find((o) => o.code === code)?.label ?? code;
              const active = code === lang;
              return (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  aria-pressed={active}
                  onClick={() => setLang(code)}
                  data-testid={`walkthrough-lang-${code}`}
                  className={cn(
                    'min-h-11 cursor-pointer rounded-full border px-3 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] sm:min-h-9',
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-300 dark:bg-indigo-300 dark:text-[#0f1419]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--ring)] hover:bg-[var(--accent-soft)]'
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-4 pb-2 pt-4 sm:px-8 sm:pt-6">
          <div className="flex items-center justify-between gap-3">
            <p
              aria-live="polite"
              className="text-xs font-medium text-[var(--muted)]"
              data-testid="walkthrough-step-counter"
            >
              {t('stepOf', { n: stepIndex + 1, total })}
            </p>
            <div className="flex gap-1.5" aria-hidden>
              {WALKTHROUGH_STEPS.map((s, i) => (
                <span
                  key={s}
                  className={cn(
                    'h-1.5 w-8 rounded-full sm:w-10',
                    i <= stepIndex ? 'bg-indigo-600 dark:bg-indigo-400' : 'bg-[var(--border)]'
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        <section className="min-w-0 px-4 pb-6 pt-2 sm:px-8 sm:pb-8" data-testid={`walkthrough-step-${step}`}>
          {step === 'assistant' && (
            <StepIntro
              kicker={t('s1Kicker')}
              title={t('s1Title')}
              body={t('s1Body')}
              headingRef={headingRef}
              items={[
                { icon: PenLine, text: t('s1P1') },
                { icon: Sparkles, text: t('s1P2') },
                { icon: ClipboardCheck, text: t('s1P3') },
                { icon: Save, text: t('s1P4') },
              ]}
            />
          )}
          {step === 'need' && (
            <StepIntro
              kicker={t('s2Kicker')}
              title={t('s2Title')}
              body={t('s2Body')}
              headingRef={headingRef}
              items={[
                { icon: BadgeCheck, text: t('s2I1') },
                { icon: KeyRound, text: t('s2I2') },
                { icon: MessageCircle, text: t('s2I3') },
                { icon: Package, text: t('s2I4') },
                { icon: Camera, text: t('s2I5') },
              ]}
            />
          )}
          {step === 'pricing' && (
            <PricingStep
              lang={lang}
              plan={plan}
              onPlan={setPlan}
              billingInterval={billingInterval}
              onBillingIntervalChange={setBillingInterval}
              businessName={businessName}
              onBusinessName={setBusinessName}
              headingRef={headingRef}
            />
          )}
          {step === 'launch' && (
            <StepIntro
              kicker={t('s4Kicker')}
              title={t('s4Title')}
              body={mode === 'first-visit' ? t('s4Ready') : t('s4ReadyPage')}
              headingRef={headingRef}
              items={[
                { icon: ClipboardCheck, text: t('s4P1') },
                { icon: Rocket, text: t('s4P2') },
                { icon: LayoutDashboard, text: t('s4P3') },
                { icon: Wallet, text: t('s4P4') },
              ]}
            />
          )}
        </section>

        <nav
          aria-label={t('regionLabel')}
          className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-3 py-3 sm:px-5"
        >
          {stepIndex > 0 ? (
            <button type="button" className={BTN_OUTLINE} onClick={() => go(-1)} data-testid="walkthrough-back">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              {t('back')}
            </button>
          ) : (
            <span aria-hidden />
          )}
          {isLast ? (
            finishControl
          ) : (
            <button type="button" className={BTN_PRIMARY} onClick={() => go(1)} data-testid="walkthrough-next">
              {t('next')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          )}
        </nav>
      </div>
    </main>
  );
}

function StepHeading({
  kicker,
  title,
  headingRef,
}: {
  kicker: string;
  title: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">{kicker}</p>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-1 text-2xl font-bold leading-tight text-[var(--foreground)] focus:outline-none sm:text-3xl"
        data-testid="walkthrough-heading"
      >
        {title}
      </h1>
    </>
  );
}

function StepIntro({
  kicker,
  title,
  body,
  items,
  headingRef,
}: {
  kicker: string;
  title: string;
  body: string;
  items: { icon: LucideIcon; text: string }[];
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <div className="min-w-0">
      <StepHeading kicker={kicker} title={title} headingRef={headingRef} />
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--muted)]">{body}</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map(({ icon: Icon, text }) => (
          <li
            key={text}
            className="flex min-w-0 items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/50 p-3 sm:p-4"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 break-words pt-1.5 text-sm leading-snug text-[var(--foreground)]">{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PricingStep({
  lang,
  plan,
  onPlan,
  billingInterval,
  onBillingIntervalChange,
  businessName,
  onBusinessName,
  headingRef,
}: {
  lang: ScriptedChatLang;
  plan: WalkthroughPlanId;
  onPlan: (p: WalkthroughPlanId) => void;
  billingInterval: BillingInterval;
  onBillingIntervalChange: (interval: BillingInterval) => void;
  businessName: string;
  onBusinessName: (v: string) => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const t = (key: WalkthroughKey, params?: Record<string, string | number>) => wtString(lang, key, params);
  const bill = walkthroughBill(plan, billingInterval);
  const planLabel = planPublicLabelLocalized(plan, lang);
  const recurringTotal =
    billingInterval === 'annual' ? bill.totalRecurringAnnualZar : bill.totalRecurringMonthlyZar;
  return (
    <div className="min-w-0">
      <StepHeading kicker={t('s3Kicker')} title={t('s3Title')} headingRef={headingRef} />
      <p className="mt-3 max-w-2xl text-lg font-semibold leading-snug text-[var(--foreground)]" data-testid="walkthrough-pricing-lead">
        {t('s3Lead', {
          hosting: formatZarAmount(HOSTING_FEE_ZAR_MONTHLY),
          hostingYear: formatZarAmount(HOSTING_FEE_ZAR_ANNUAL),
        })}
      </p>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
        {t('s3Sub', {
          setupMonthly: formatZarAmount(SETUP_FEE_ZAR),
          setupAnnual: formatZarAmount(SETUP_FEE_ANNUAL_ZAR),
          discount: SETUP_FEE_ANNUAL_DISCOUNT_PERCENT,
        })}
      </p>

      <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
          <PlanBillingIntervalToggle
            value={billingInterval}
            onChange={onBillingIntervalChange}
            lang={lang}
            className="max-w-md"
          />
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-semibold text-[var(--foreground)]">{t('s3PlanLegend')}</legend>
            <div className="grid grid-cols-2 gap-2">
              {WALKTHROUGH_PLAN_IDS.map((id) => {
                const facts = walkthroughPlanFacts(id);
                const checked = id === plan;
                return (
                  <label
                    key={id}
                    data-testid={`walkthrough-plan-${id}`}
                    className={cn(
                      'relative flex min-h-16 min-w-0 cursor-pointer flex-col justify-center rounded-xl border-2 px-3 py-2 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ring)] has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-[var(--ring-offset)]',
                      checked
                        ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-300 dark:bg-indigo-950/50'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--ring)] hover:bg-[var(--accent-soft)]'
                    )}
                  >
                    <input
                      type="radio"
                      name="walkthrough-plan"
                      value={id}
                      checked={checked}
                      onChange={() => onPlan(id)}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between gap-1">
                      <span className="min-w-0 truncate text-sm font-semibold text-[var(--foreground)]">
                        {planPublicLabelLocalized(id, lang)}
                      </span>
                      {checked ? (
                        <BadgeCheck className="h-4 w-4 shrink-0 text-indigo-700 dark:text-indigo-300" aria-hidden />
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        'text-xs',
                        checked ? 'text-indigo-900 dark:text-indigo-100' : 'text-[var(--muted)]'
                      )}
                    >
                      {t('planPerMonth', { price: formatZarAmount(facts.monthlyZar) })}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="min-w-0">
            <label htmlFor="walkthrough-business-name" className="mb-1 block text-sm font-medium text-[var(--foreground)]">
              {t('nameLabel')}
            </label>
            <input
              id="walkthrough-business-name"
              type="text"
              autoComplete="off"
              maxLength={60}
              value={businessName}
              onChange={(e) => onBusinessName(e.target.value)}
              placeholder={t('namePlaceholder')}
              className="min-h-11 w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-base text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] sm:text-sm"
              data-testid="walkthrough-business-name"
            />
          </div>

        </div>

        <SitePreview lang={lang} plan={plan} businessName={businessName} />

          <section
            aria-labelledby="walkthrough-bill-title"
            className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--background)]/50 p-4 lg:col-start-1 lg:row-start-2"
            data-testid="walkthrough-bill"
          >
            <h2 id="walkthrough-bill-title" className="text-sm font-semibold text-[var(--foreground)]">
              {t('billTitle')}
            </h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="min-w-0 text-[var(--muted)]">{t('billPlan', { plan: planLabel })}</dt>
                <dd className="shrink-0 font-medium text-[var(--foreground)]">
                  {formatZarAmount(bill.planRecurringZar)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="min-w-0 text-[var(--muted)]">{t('billHosting')}</dt>
                <dd className="shrink-0 font-medium text-[var(--foreground)]">
                  {bill.hostingMonthlyZar ? formatZarAmount(bill.hostingMonthlyZar) : t('billIncluded')}
                </dd>
              </div>
              <div
                className="flex items-baseline justify-between gap-3"
                data-testid="walkthrough-bill-setup-fee"
              >
                <dt className="min-w-0 text-[var(--muted)]">
                  {t('billSetupFee')}
                  {billingInterval === 'annual' && bill.setupFeeOnceOffZar > 0
                    ? ` ${t('billSetupFeeAnnualNote', { discount: SETUP_FEE_ANNUAL_DISCOUNT_PERCENT })}`
                    : ''}
                </dt>
                <dd className="shrink-0 font-medium text-[var(--foreground)]">
                  {formatZarAmount(bill.setupFeeOnceOffZar)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-[var(--border)] pt-2">
                <dt className="min-w-0 font-semibold text-[var(--foreground)]">
                  {billingInterval === 'annual' ? t('billTotalAnnual') : t('billTotal')}
                </dt>
                <dd className="shrink-0 text-base font-bold text-[var(--foreground)]" data-testid="walkthrough-bill-total">
                  {formatZarAmount(recurringTotal)}
                </dd>
              </div>
            </dl>
            {billingInterval === 'monthly' ? (
              <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                {t('billYear', { price: formatZarAmount(bill.totalRecurringAnnualZar) })}
              </p>
            ) : null}
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              {t('billDomain', {
                price: formatZarMoney(walkthroughDomainPriceZarPerYear()),
                startPlan: planPublicLabelLocalized('start', lang),
              })}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">{t('billFine')}</p>
          </section>
      </div>
    </div>
  );
}

function SitePreview({
  lang,
  plan,
  businessName,
}: {
  lang: ScriptedChatLang;
  plan: WalkthroughPlanId;
  businessName: string;
}) {
  const t = (key: WalkthroughKey, params?: Record<string, string | number>) => wtString(lang, key, params);
  const facts = walkthroughPlanFacts(plan);
  const name = businessName.trim() || t('namePlaceholder');
  const slug = previewSlug(businessName, t('previewSlugDefault'));
  const address = facts.ownDomain ? `${slug}.co.za` : `${slug}.vercel.app`;
  const summaryParts = [
    facts.cardCheckout ? t('previewSummaryCard', { address }) : t('previewSummaryWhatsApp', { address }),
  ];
  if (facts.courierAndBookings) summaryParts.push(t('previewSummaryExtras'));
  if (facts.newsSite) summaryParts.push(t('previewSummaryNews'));

  const chips: { icon: LucideIcon; text: string }[] = [];
  if (facts.courierAndBookings) {
    chips.push({ icon: CalendarClock, text: t('previewBook') });
    chips.push({ icon: Truck, text: t('previewCourier') });
  }

  return (
    <figure className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1" data-testid="walkthrough-preview" data-plan={plan}>
      <figcaption className="mb-2 text-sm font-semibold text-[var(--foreground)]">{t('previewLabel')}</figcaption>
      <div
        aria-hidden
        className="min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)] shadow-md shadow-black/5"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2">
          <span className="flex shrink-0 gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md bg-[var(--background)] px-2 py-1 text-xs text-[var(--foreground)]">
            <Globe className="h-3 w-3 shrink-0 text-[var(--muted)]" />
            <span className="min-w-0 truncate" data-testid="walkthrough-preview-address">{address}</span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-2">
          <span className="min-w-0 truncate text-sm font-bold text-[var(--foreground)]">{name}</span>
          <span className="flex shrink-0 items-center gap-1 text-xs text-[var(--muted)]">
            {facts.newsSite ? <Newspaper className="h-3.5 w-3.5" /> : <Package className="h-3.5 w-3.5" />}
            {facts.newsSite ? t('previewNews') : t('previewShop')}
          </span>
        </div>
        <div className="space-y-3 p-3">
          {facts.newsSite ? (
            <div className="space-y-2">
              <div className="h-20 rounded-lg bg-gradient-to-br from-rose-200 to-indigo-200 dark:from-rose-900/60 dark:to-indigo-900/60" />
              <p className="text-xs font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-300">{t('previewStory')}</p>
              <div className="h-2.5 w-11/12 rounded bg-[var(--border)]" />
              <div className="h-2.5 w-3/4 rounded bg-[var(--border)]" />
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="h-10 rounded bg-[var(--accent-soft)]" />
                <div className="h-10 rounded bg-[var(--accent-soft)]" />
                <div className="h-10 rounded bg-[var(--accent-soft)]" />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3">
              <div className="h-20 rounded-lg bg-gradient-to-br from-amber-200 to-indigo-200 dark:from-amber-900/60 dark:to-indigo-900/60" />
              <div className="min-w-0 space-y-2">
                <div className="h-2.5 w-4/5 rounded bg-[var(--border)]" />
                <div className="h-2.5 w-1/2 rounded bg-[var(--border)]" />
                <span
                  className={cn(
                    'inline-flex max-w-full items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-white',
                    facts.cardCheckout ? 'bg-indigo-700' : 'bg-emerald-700'
                  )}
                  data-testid="walkthrough-preview-cta"
                >
                  {facts.cardCheckout ? <CreditCard className="h-3.5 w-3.5 shrink-0" /> : <MessageCircle className="h-3.5 w-3.5 shrink-0" />}
                  <span className="min-w-0 truncate">{facts.cardCheckout ? t('previewCard') : t('previewWhatsApp')}</span>
                </span>
              </div>
            </div>
          )}
          {chips.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {chips.map(({ icon: Icon, text }) => (
                <span
                  key={text}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-1 text-xs text-[var(--foreground)]"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {text}
                </span>
              ))}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-[var(--border)] pt-2 text-xs text-[var(--muted)]">
            <span className="inline-flex items-center gap-1">
              <Package className="h-3.5 w-3.5" />
              {t('previewProducts', { count: formatZaCount(facts.maxProducts) })}
            </span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              {t('previewAiEdits', { count: formatZaCount(facts.monthlyAiEdits) })}
            </span>
          </div>
        </div>
      </div>
      <p aria-live="polite" className="mt-2 text-sm leading-snug text-[var(--muted)]" data-testid="walkthrough-preview-summary">
        {summaryParts.join(' ')}
      </p>
    </figure>
  );
}


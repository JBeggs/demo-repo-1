'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, User } from 'lucide-react';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import { BUILTIN_STOREFRONT_AUTH } from '@/lib/storefront/builtin-storefront';
import { ensurePrimaryContrastForWhiteText } from '@/lib/color/ensure-primary-contrast';
import { sfString } from '@/lib/i18n/storefront-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

type StorefrontAccountNavProps = {
  brandColor: string;
  className?: string;
  /** Render actions inline (e.g. inside the house mobile menu) — no nested menu button. */
  inline?: boolean;
  onNavigate?: () => void;
};

const headerLinkClass =
  'rounded-lg px-3 py-2 text-sm font-medium text-[var(--muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--foreground)]';

export function StorefrontAccountNav({
  brandColor,
  className,
  inline = false,
  onNavigate,
  lang,
}: StorefrontAccountNavProps & { lang?: string | null }) {
  const uiLang = asScriptedChatLang(lang || 'en');
  const { isAuthenticated, profile, canManageSite, logout: customerLogout } = useCustomerAuth();
  const {
    isAuthenticated: ownerAuthed,
    canManageCompany,
    user: ownerUser,
    logout: ownerLogout,
  } = useAuth();
  const showOwnerLinks = canManageSite || (ownerAuthed && canManageCompany);
  const showAccountNav =
    isAuthenticated || showOwnerLinks || (ownerAuthed && canManageCompany);
  const [accountOpen, setAccountOpen] = useState(false);

  const email = profile?.email || ownerUser?.email;
  const signupBg = ensurePrimaryContrastForWhiteText(brandColor).primary;
  const signupClass =
    'inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2.5 text-center text-sm font-semibold hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]';
  const signupStyle = { backgroundColor: signupBg, color: '#FFFFFF' as const };

  const signOut = () => {
    if (isAuthenticated) customerLogout();
    if (ownerAuthed) ownerLogout();
    setAccountOpen(false);
    onNavigate?.();
  };

  const signOutButton = (
    <button
      type="button"
      className={cn(
        'shrink-0 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--foreground)]',
        'hover:bg-[var(--accent-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]'
      )}
      onClick={signOut}
    >
      {sfString(uiLang, 'accountSignOut')}
    </button>
  );

  const shopperLinkClass = (inMenu: boolean) =>
    inMenu
      ? 'block rounded-lg px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--accent-soft)]'
      : 'block px-3 py-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]';

  const shopperAccountLinks = (inMenu: boolean) => (
    <>
      <Link
        href="/account"
        className={shopperLinkClass(inMenu)}
        onClick={() => {
          setAccountOpen(false);
          onNavigate?.();
        }}
      >
        {sfString(uiLang, 'accountMyAccount')}
      </Link>
      <Link
        href="/account#orders"
        className={shopperLinkClass(inMenu)}
        onClick={() => {
          setAccountOpen(false);
          onNavigate?.();
        }}
      >
        {sfString(uiLang, 'accountMyOrders')}
      </Link>
    </>
  );

  const showShopperDropdown = showAccountNav && !showOwnerLinks && isAuthenticated;

  const accountDropdown = showShopperDropdown ? (
    <div className="relative shrink-0">
      <button
        type="button"
        className={cn(headerLinkClass, 'inline-flex items-center gap-1 text-[var(--foreground)]')}
        onClick={() => setAccountOpen((v) => !v)}
        aria-expanded={accountOpen}
      >
        <User className="h-4 w-4" aria-hidden />
        {sfString(uiLang, 'accountMenuLabel')}
        <ChevronDown className="h-3 w-3" aria-hidden />
      </button>
      {accountOpen ? (
        <div className="absolute right-0 z-50 mt-2 min-w-[12rem] rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 text-sm shadow-lg">
          {email ? (
            <p className="border-b border-[var(--border)] px-3 py-2 text-xs text-[var(--muted)]">
              {email}
            </p>
          ) : null}
          {shopperAccountLinks(false)}
        </div>
      ) : null}
    </div>
  ) : null;

  if (inline) {
    if (!showAccountNav) {
      return (
        <div className={cn('flex flex-col gap-2', className)}>
          <Link
            href={BUILTIN_STOREFRONT_AUTH.customerLogin}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-center text-sm font-medium text-[var(--foreground)]"
            onClick={onNavigate}
          >
            {sfString(uiLang, 'accountSignIn')}
          </Link>
          <Link
            href={BUILTIN_STOREFRONT_AUTH.customerSignup}
            className={cn(signupClass, 'inline-flex min-h-11 items-center justify-center px-4 py-2 text-center text-sm font-medium')}
            style={signupStyle}
            onClick={onNavigate}
          >
            {sfString(uiLang, 'accountSignUp')}
          </Link>
        </div>
      );
    }

    return (
      <div className={cn('flex flex-col gap-3', className)}>
        {email ? <p className="text-sm text-[var(--muted)]">{email}</p> : null}
        {showOwnerLinks ? (
          <p className="text-xs text-[var(--muted)]">
            {sfString(uiLang, 'accountOwnerHubHint')}
          </p>
        ) : (
          <div className="flex flex-col gap-1">{shopperAccountLinks(true)}</div>
        )}
        {signOutButton}
      </div>
    );
  }

  return (
    <div className={cn('flex shrink-0 items-center gap-2', className)}>
      {!showAccountNav ? (
        <>
          <Link href={BUILTIN_STOREFRONT_AUTH.customerLogin} className={cn(headerLinkClass, 'min-h-11')}>
            {sfString(uiLang, 'accountSignIn')}
          </Link>
          <Link href={BUILTIN_STOREFRONT_AUTH.customerSignup} className={signupClass} style={signupStyle}>
            {sfString(uiLang, 'accountSignUp')}
          </Link>
        </>
      ) : (
        <>
          {signOutButton}
          {accountDropdown}
        </>
      )}
    </div>
  );
}
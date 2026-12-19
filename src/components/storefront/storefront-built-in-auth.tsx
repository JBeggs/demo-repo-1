import Link from 'next/link';
import { BUILTIN_STOREFRONT_AUTH } from '@/lib/storefront/builtin-storefront';

/** Footer auth block — always present on generated storefront layouts. */
export function StorefrontBuiltInFooterAuth() {
  return (
    <div className="flex flex-wrap gap-3">
      <Link href={BUILTIN_STOREFRONT_AUTH.customerLogin} className="hover:text-[var(--foreground)]">
        Login
      </Link>
      <Link href={BUILTIN_STOREFRONT_AUTH.customerSignup} className="hover:text-[var(--foreground)]">
        Sign up
      </Link>
      <Link href={BUILTIN_STOREFRONT_AUTH.customerAccount} className="hover:text-[var(--foreground)]">
        My account
      </Link>
    </div>
  );
}
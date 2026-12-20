import { StorefrontChildPage } from '@/components/storefront/with-storefront';

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <StorefrontChildPage activeNav="shop" mainClassName="mx-auto max-w-3xl px-4 py-10">
      {children}
    </StorefrontChildPage>
  );
}
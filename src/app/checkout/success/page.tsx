import Link from 'next/link';

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
      <h1 className="text-2xl font-bold text-[var(--foreground)]">Thank you!</h1>
      <p className="mt-3 text-[var(--muted)]">
        {order ? `Order ${order} was received.` : 'Your order was received.'}
      </p>
      <Link href="/" className="mt-8 text-[var(--accent)] font-medium">
        Back to store
      </Link>
    </div>
  );
}
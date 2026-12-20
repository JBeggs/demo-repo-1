import { redirect } from 'next/navigation';

/** Legacy URL — canonical sign-in is `/login`. */
export default async function AccountLoginRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (typeof value === 'string') q.set(key, value);
    else if (Array.isArray(value) && value[0]) q.set(key, value[0]);
  }
  const query = q.toString();
  redirect(query ? `/login?${query}` : '/login');
}
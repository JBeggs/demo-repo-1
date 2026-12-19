'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import type { StoreOrder } from '@/lib/store/cart-types';
import { getCustomerTokens } from '@/lib/customer-auth/storage';
import { formatCurrency } from '@/lib/utils';

type AddressForm = {
  id?: string;
  label: string;
  line1: string;
  line2: string;
  city: string;
  province: string;
  postal_code: string;
  country: string;
  is_default: boolean;
};

export default function CustomerAccountPage() {
  const { isAuthenticated, profile, loading, logout } = useCustomerAuth();
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState<AddressForm>({
    label: 'Home',
    line1: '',
    line2: '',
    city: '',
    province: '',
    postal_code: '',
    country: 'ZA',
    is_default: true,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    const tokens = getCustomerTokens();
    if (!tokens?.access) return;
    const authHeader = { Authorization: `Bearer ${tokens.access}` };
    void fetch('/api/store/customer/orders', { headers: authHeader })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .catch(() => undefined);

    if (profile?.isStoreOwner) {
      setProfileError('Store owners manage the business from the dashboard, not shopper profiles.');
      return;
    }

    void fetch('/api/store/customer/profile', { headers: authHeader })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setProfileError(d.error);
        else if (d.profile?.phone) setPhone(d.profile.phone);
      })
      .catch(() => undefined);

    void fetch('/api/store/customer/addresses', { headers: authHeader })
      .then((r) => r.json())
      .then((d) => {
        const list = (d.addresses || []) as AddressForm[];
        const def = list.find((a) => a.is_default) || list[0];
        if (def) setAddress({ ...def, line2: def.line2 || '' });
      })
      .catch(() => undefined);
  }, [isAuthenticated, profile?.isStoreOwner]);

  if (loading) {
    return <p className="text-[var(--muted)]">Loading…</p>;
  }

  if (!isAuthenticated || !profile) {
    return (
      <div className="space-y-4 rounded-xl border border-[var(--border)] p-6">
        <p className="text-[var(--muted)]">Sign in to view your profile and orders.</p>
        <div className="flex gap-3">
          <Link href="/login">
            <Button type="button">Login</Button>
          </Link>
          <Link href="/account/signup">
            <Button type="button" variant="outline">
              Sign up
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  async function saveAddress() {
    const tokens = getCustomerTokens();
    if (!tokens?.access) return;
    setSaved(false);
    const headers = {
      Authorization: `Bearer ${tokens.access}`,
      'Content-Type': 'application/json',
    };
    const body = {
      label: address.label,
      line1: address.line1,
      line2: address.line2 || undefined,
      city: address.city,
      province: address.province || undefined,
      postal_code: address.postal_code,
      country: address.country,
      is_default: address.is_default,
    };
    const url = address.id
      ? `/api/store/customer/addresses/${address.id}`
      : '/api/store/customer/addresses';
    const res = await fetch(url, {
      method: address.id ? 'PATCH' : 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.address?.id) setAddress((a) => ({ ...a, id: data.address.id }));
      setSaved(true);
    }
  }

  async function savePhone() {
    const tokens = getCustomerTokens();
    if (!tokens?.access) return;
    await fetch('/api/store/customer/profile', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${tokens.access}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ phone }),
    });
    setSaved(true);
  }

  return (
    <div className="space-y-10">
      <section className="space-y-2">
        <h1 className="text-2xl font-bold">My account</h1>
        <p className="text-sm text-[var(--muted)]">
          {profile.firstName} {profile.lastName} · {profile.email}
        </p>
        <Button variant="ghost" size="sm" onClick={logout}>
          Sign out
        </Button>
      </section>

      {profileError ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {profileError}
        </p>
      ) : (
        <>
          <section className="space-y-4 rounded-xl border border-[var(--border)] p-6">
            <h2 className="text-lg font-semibold">Contact</h2>
            <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Button type="button" onClick={savePhone}>
              Save phone
            </Button>
          </section>

          <section className="space-y-4 rounded-xl border border-[var(--border)] p-6">
            <h2 className="text-lg font-semibold">Saved delivery address</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                className="sm:col-span-2"
                label="Label"
                value={address.label}
                onChange={(e) => setAddress((a) => ({ ...a, label: e.target.value }))}
              />
              <Input
                className="sm:col-span-2"
                label="Street"
                value={address.line1}
                onChange={(e) => setAddress((a) => ({ ...a, line1: e.target.value }))}
              />
              <Input
                className="sm:col-span-2"
                label="Line 2"
                value={address.line2}
                onChange={(e) => setAddress((a) => ({ ...a, line2: e.target.value }))}
              />
              <Input
                label="City"
                value={address.city}
                onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
              />
              <Input
                label="Postal code"
                value={address.postal_code}
                onChange={(e) => setAddress((a) => ({ ...a, postal_code: e.target.value }))}
              />
            </div>
            <Button type="button" onClick={saveAddress}>
              Save address
            </Button>
            {saved && <p className="text-sm text-green-600">Saved.</p>}
          </section>
        </>
      )}

      <section id="orders" className="space-y-4 rounded-xl border border-[var(--border)] p-6">
        <h2 className="text-lg font-semibold">Order history</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span className="font-medium">{o.orderNumber}</span>
                <span className="text-[var(--muted)]">{new Date(o.createdAt).toLocaleDateString()}</span>
                <span>{formatCurrency(o.total)}</span>
                <span className="capitalize text-[var(--muted)]">{o.paymentStatus}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
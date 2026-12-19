'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function NewsletterSignup({ brandColor }: { brandColor: string }) {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/store/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Subscribe failed');
      return;
    }
    setDone(true);
    setEmail('');
  }

  if (done) return <p className="text-sm text-green-600">You are on the list. Thank you!</p>;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row">
      <Input
        type="email"
        required
        placeholder="Email for updates"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="flex-1"
      />
      <Button type="submit" style={{ backgroundColor: brandColor }}>
        Subscribe
      </Button>
      {error && <p className="text-sm text-red-600 sm:w-full">{error}</p>}
    </form>
  );
}
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { sfString } from '@/lib/i18n/storefront-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

export function ContactForm({
  brandColor,
  lang,
}: {
  brandColor: string;
  lang?: string | null;
}) {
  const uiLang = asScriptedChatLang(lang || 'en');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('sending');
    try {
      const res = await fetch('/api/store/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payload: { name, email, message },
        }),
      });
      if (!res.ok) throw new Error('Failed');
      setStatus('sent');
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setStatus('error');
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-3">
      <Input
        placeholder={sfString(uiLang, 'contactPlaceholderName')}
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <Input
        type="email"
        placeholder={sfString(uiLang, 'placeholderEmail')}
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Textarea
        placeholder={sfString(uiLang, 'contactPlaceholderHelp')}
        required
        rows={4}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <Button type="submit" disabled={status === 'sending'} style={{ backgroundColor: brandColor }}>
        {status === 'sending'
          ? sfString(uiLang, 'contactSending')
          : sfString(uiLang, 'contactSendMessage')}
      </Button>
      {status === 'sent' && (
        <p className="text-sm text-[var(--accent)]">{sfString(uiLang, 'contactThanks')}</p>
      )}
      {status === 'error' && (
        <p className="text-sm text-[var(--muted)]">{sfString(uiLang, 'contactError')}</p>
      )}
    </form>
  );
}
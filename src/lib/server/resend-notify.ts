import { loadSiteConfigFromDisk } from './load-site-config';

export async function sendLeadNotificationEmail(payload: Record<string, string>): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  const config = await loadSiteConfigFromDisk();
  const to = config?.contact.email;
  if (!to) return;

  const from = process.env.RESEND_FROM || 'onboarding@resend.dev';
  const lines = Object.entries(payload).map(([k, v]) => `${k}: ${v}`);

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `New contact lead — ${config?.name || 'Store'}`,
      text: lines.join('\n'),
    }),
  });
}
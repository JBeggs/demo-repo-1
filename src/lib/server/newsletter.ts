import { loadSiteConfigFromDisk } from './load-site-config';
import { mergeIntegrationsSettings } from '@/lib/site-config-commerce';
import { mockApiEnabled, mockBackend } from './mock-backend';

export async function subscribeNewsletter(input: { email: string; name?: string }) {
  const config = await loadSiteConfigFromDisk();
  const integrations = mergeIntegrationsSettings(config?.integrations);
  const provider = integrations.newsletterProvider;

  if (provider === 'none') {
    if (mockApiEnabled()) {
      mockBackend.storeNewsletterSubscribe(input.email);
      return;
    }
    throw new Error('Newsletter is not enabled. In owner Settings, Integrations, choose "3pillars backend" to turn it on.');
  }

  if (provider === 'backend') {
    const base = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';
    const slug = config?.companySlug;
    const res = await fetch(`${base}/v1/newsletter/public/${slug}/subscribe/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: input.email, name: input.name }),
    });
    if (!res.ok) {
      throw new Error('Backend newsletter endpoint not available yet — see docs/BACKEND_COMMERCE.md');
    }
    return;
  }
}

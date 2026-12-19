'use client';

import { useCallback, useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppImage } from '@/components/ui/app-image';
import { productImages } from '@/lib/api';
import type { StoreLayoutId } from '@/lib/site-config';
import {
  OWNER_EDITOR_QUICK_BY_TAB,
  type OwnerEditorTabId,
} from '@/lib/owner/owner-editor-tabs';
import {
  PAGE_HERO_LABELS,
  type PageHeroOverlayFields,
  type StorefrontPageHeroId,
} from '@/lib/seo/page-hero-content';
import {
  ownerFetchNetworkErrorMessage,
  readOwnerFetchJson,
} from '@/lib/owner/owner-api-response';
import { isOwnerSessionExpiredError, ownerFetch } from '@/lib/owner/owner-fetch';
import { ownerEditorAiProfile, ownerTabHasCustomAi } from '@/lib/owner/owner-editor-ai-profile';
import { cn } from '@/lib/utils';
import { IMAGE_UPLOAD_ACCEPT_ATTR, validateImageUploadFile } from '@/lib/uploads/image-upload-policy';
import { imageUploadRejectAlertMessage } from '@/lib/i18n/image-upload-messages';
import { ImageUploadLimitsHint } from '@/components/ui/image-upload-limits-hint';
import { imageUploadInlineErrorMessage } from '@/lib/uploads/parse-image-upload-error';

const LAYOUTS: StoreLayoutId[] = ['modern', 'classic', 'minimal', 'bold', 'grid', 'story'];

type EditorState = {
  brandColor: string;
  layout: StoreLayoutId;
  logoUrl: string;
  pageHeroes: Record<string, PageHeroOverlayFields>;
  enabledHeroPages: StorefrontPageHeroId[];
  siteIconsConfigured: boolean;
  integrations: { calcomUrl?: string; newsletterProvider?: string };
  commerce: {
    flatRateShippingZar: number;
    collectionEnabled: boolean;
    paymentProviders: string[];
  };
  storefront: {
    announcementText?: string;
    contactHours?: string;
    contactResponseNote?: string;
    trustNotes?: string;
  };
};

export function OwnerEditorDirectControls({
  activeTab,
  headers,
  onQuickAction,
  onPrefill,
  onError,
  onSessionExpired,
  onSaved,
}: {
  activeTab: OwnerEditorTabId;
  headers: () => Record<string, string>;
  onQuickAction: (message: string) => void;
  /** Puts starter text in the AI box without sending it. */
  onPrefill: (text: string) => void;
  onError: (message: string | null) => void;
  onSessionExpired: (v: boolean) => void;
  onSaved?: () => void;
}) {
  const [state, setState] = useState<EditorState | null>(null);
  const [heroPage, setHeroPage] = useState<StorefrontPageHeroId>('home');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [suggesting, setSuggesting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    onError(null);
    onSessionExpired(false);
    try {
      const res = await ownerFetch('/api/owner/editor', { headers: headers() });
      const parsed = await readOwnerFetchJson<EditorState>(res, '/api/owner/editor/');
      if (!parsed.ok) {
        onError(parsed.error);
        if (parsed.status === 401) onSessionExpired(true);
        return;
      }
      const data = parsed.data;
      setState({ ...data, storefront: data.storefront ?? {} });
      if (data.enabledHeroPages?.length) {
        setHeroPage(data.enabledHeroPages[0]);
      }
    } catch (e) {
      if (isOwnerSessionExpiredError(e)) {
        onSessionExpired(true);
        return;
      }
      onError(ownerFetchNetworkErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [headers, onError, onSessionExpired]);

  useEffect(() => {
    void load();
  }, [load]);

  const patchOverlay = async (body: Record<string, unknown>) => {
    setSaving(true);
    onError(null);
    onSessionExpired(false);
    try {
      const res = await ownerFetch('/api/owner/editor', {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify(body),
      });
      const parsed = await readOwnerFetchJson(res, '/api/owner/editor/');
      if (!parsed.ok) {
        onError(parsed.error);
        if (parsed.status === 401) onSessionExpired(true);
        return false;
      }
      await load();
      onSaved?.();
      return true;
    } catch (e) {
      if (isOwnerSessionExpiredError(e)) {
        onSessionExpired(true);
        return false;
      }
      onError(ownerFetchNetworkErrorMessage(e));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const logoLimitsId = useId();
  const heroLimitsId = useId();
  const logoInputId = useId();
  const heroInputId = useId();
  const [logoUploadAlert, setLogoUploadAlert] = useState<string | null>(null);
  const [heroUploadAlert, setHeroUploadAlert] = useState<string | null>(null);

  const uploadImage = async (file: File): Promise<string> => {
    const row = await productImages.upload(file);
    return row.url;
  };

  const runImageUpload = async (
    file: File,
    setAlert: (msg: string | null) => void,
    onUrl: (url: string) => void | Promise<void>
  ) => {
    const checked = validateImageUploadFile(file);
    if (!checked.ok) {
      setAlert(imageUploadRejectAlertMessage(file.name, checked.reason, file.size, 'en'));
      return;
    }
    setAlert(null);
    try {
      const url = await uploadImage(file);
      await onUrl(url);
    } catch (err) {
      onError(imageUploadInlineErrorMessage(err, '/v1/products/images/upload/'));
    }
  };

  if (loading || !state) {
    return (
      <div className="flex justify-center py-8 text-[var(--muted)]">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
        <span className="sr-only">Loading editor controls</span>
      </div>
    );
  }

  const aiProfile = ownerEditorAiProfile(activeTab);
  const quick = ownerTabHasCustomAi(activeTab)
    ? aiProfile.chips.map((c) => ({ label: c.label, message: c.text, mode: c.mode }))
    : OWNER_EDITOR_QUICK_BY_TAB[activeTab].map((a) => ({ ...a, mode: 'send' as const }));

  const heroDraft = state.pageHeroes[heroPage] || {};

  const setHeroField = (patch: Partial<PageHeroOverlayFields>) => {
    setState((s) =>
      s
        ? {
            ...s,
            pageHeroes: {
              ...s.pageHeroes,
              [heroPage]: { ...s.pageHeroes[heroPage], ...patch },
            },
          }
        : s
    );
  };

  return (
    <OptionBox>
      <div className="flex flex-wrap gap-2">
        {quick.map((action) => (
          <Button
            key={action.label}
            type="button"
            size="sm"
            variant="outline"
            onClick={() => (action.mode === 'prefill' ? onPrefill(action.message) : onQuickAction(action.message))}
          >
            {action.label}
          </Button>
        ))}
      </div>

      {activeTab === 'brand' && (
        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-sm font-medium text-[var(--foreground)]">Logo</p>
            {state.logoUrl ? (
              <div className="relative mt-2 h-20 w-20 overflow-hidden rounded-lg border border-[var(--border)]">
                <AppImage src={state.logoUrl} alt="" fill className="object-contain p-1" />
              </div>
            ) : (
              <p className="mt-2 text-sm text-[var(--muted)]">No logo yet.</p>
            )}
            <label htmlFor={logoInputId} className="mt-3 block text-sm text-[var(--muted)]">
              <span className="font-medium text-[var(--foreground)]">Upload or replace</span>
            </label>
            <ImageUploadLimitsHint id={logoLimitsId} className="mt-1 text-xs text-[var(--muted)]" />
            <input
              id={logoInputId}
              type="file"
              accept={IMAGE_UPLOAD_ACCEPT_ATTR}
              aria-describedby={logoLimitsId}
              className="mt-1 block w-full text-sm text-[var(--foreground)]"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                void runImageUpload(file, setLogoUploadAlert, async (url) => {
                  setState((s) => (s ? { ...s, logoUrl: url } : s));
                  await patchOverlay({ brand: { logoUrl: url } });
                });
              }}
            />
            {logoUploadAlert ? (
              <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
                {logoUploadAlert}
              </p>
            ) : null}
            <p className="mt-2 text-xs text-[var(--muted)]">
              Logo updates apply immediately on your site. Favicon files are regenerated on your
              next publish — until then the browser may keep showing the previous icon.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Brand colour"
              value={state.brandColor}
              onChange={(e) => setState((s) => (s ? { ...s, brandColor: e.target.value } : s))}
            />
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-[var(--foreground)]">Layout</span>
              <select
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
                value={state.layout}
                onChange={(e) =>
                  setState((s) => (s ? { ...s, layout: e.target.value as StoreLayoutId } : s))
                }
              >
                {LAYOUTS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Button
            type="button"
            disabled={saving}
            isLoading={saving}
            onClick={() =>
              void patchOverlay({
                brand: { brandColor: state.brandColor, layout: state.layout, logoUrl: state.logoUrl },
              })
            }
          >
            Save brand
          </Button>
        </div>
      )}

      {activeTab === 'pages' && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-2">
            {state.enabledHeroPages.map((id) => (
              <button
                key={id}
                type="button"
                className={cn(
                  'rounded-lg px-3 py-1.5 text-sm font-medium',
                  heroPage === id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--muted)] hover:bg-[var(--accent-soft)]'
                )}
                onClick={() => setHeroPage(id)}
              >
                {PAGE_HERO_LABELS[id]}
              </button>
            ))}
          </div>
          <Input
            label="Heading"
            value={heroDraft.heading || ''}
            onChange={(e) => setHeroField({ heading: e.target.value })}
          />
          <Textarea
            label="Subline"
            rows={3}
            value={heroDraft.subline || ''}
            onChange={(e) => setHeroField({ subline: e.target.value })}
          />
          {heroPage === 'home' ? (
            <>
              <Input
                label="Button label (optional)"
                value={heroDraft.buttonLabel || ''}
                onChange={(e) => setHeroField({ buttonLabel: e.target.value })}
              />
              <Input
                label="Button link (optional)"
                value={heroDraft.buttonHref || ''}
                onChange={(e) => setHeroField({ buttonHref: e.target.value })}
              />
            </>
          ) : null}
          <label htmlFor={heroInputId} className="block text-sm text-[var(--muted)]">
            <span className="font-medium text-[var(--foreground)]">Hero image (optional)</span>
          </label>
          <ImageUploadLimitsHint id={heroLimitsId} className="mt-1 text-xs text-[var(--muted)]" />
          <input
            id={heroInputId}
            type="file"
            accept={IMAGE_UPLOAD_ACCEPT_ATTR}
            aria-describedby={heroLimitsId}
            className="mt-1 block w-full text-sm text-[var(--foreground)]"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              void runImageUpload(file, setHeroUploadAlert, async (url) => {
                setHeroField({ imageUrl: url });
              });
            }}
          />
          {heroUploadAlert ? (
            <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
              {heroUploadAlert}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={suggesting}
              isLoading={suggesting}
              onClick={async () => {
                setSuggesting(true);
                onError(null);
                try {
                  const res = await ownerFetch('/api/owner/editor/suggest-hero', {
                    method: 'POST',
                    headers: headers(),
                    body: JSON.stringify({ pageId: heroPage }),
                  });
                  const parsed = await readOwnerFetchJson<{
                    heading?: string;
                    subline?: string;
                  }>(res, '/api/owner/editor/suggest-hero/');
                  if (!parsed.ok) {
                    onError(parsed.error);
                    if (parsed.status === 401) onSessionExpired(true);
                    return;
                  }
                  const data = parsed.data;
                  setHeroField({
                    heading: data.heading || heroDraft.heading,
                    subline: data.subline || heroDraft.subline,
                  });
                } finally {
                  setSuggesting(false);
                }
              }}
            >
              Suggest heading & subline
            </Button>
            <Button
              type="button"
              disabled={saving}
              isLoading={saving}
              onClick={() =>
                void patchOverlay({
                  pageHeroes: { [heroPage]: state.pageHeroes[heroPage] || {} },
                })
              }
            >
              Save hero
            </Button>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div className="mt-4 space-y-2 text-sm text-[var(--muted)]">
          <p>Add or edit products in the product manager.</p>
          <Link href="/products" className="font-medium text-[var(--accent)] underline">
            Open products
          </Link>
        </div>
      )}

      {activeTab === 'blog' && (
        <div className="mt-4 space-y-2 text-sm text-[var(--muted)]">
          <p>Posts you save as a draft or publish from the AI box below are listed on the Newsroom page.</p>
          <Link href="/news" className="font-medium text-[var(--accent)] underline">
            Open the Newsroom
          </Link>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="mt-4 space-y-3">
          <Input
            label="Flat-rate shipping (ZAR)"
            type="number"
            min={0}
            value={state.commerce.flatRateShippingZar}
            onChange={(e) =>
              setState((s) =>
                s
                  ? {
                      ...s,
                      commerce: {
                        ...s.commerce,
                        flatRateShippingZar: Number(e.target.value),
                      },
                    }
                  : s
              )
            }
          />
          <label className="flex items-center gap-2 text-sm text-[var(--foreground)]">
            <input
              type="checkbox"
              checked={state.commerce.collectionEnabled}
              onChange={(e) =>
                setState((s) =>
                  s
                    ? {
                        ...s,
                        commerce: { ...s.commerce, collectionEnabled: e.target.checked },
                      }
                    : s
                )
              }
            />
            Allow collection at checkout
          </label>
          <p className="text-xs text-[var(--muted)]">
            Payment providers and checkout toggles:{' '}
            <Link href="/owner?tab=settings" className="text-[var(--accent)] underline">
              Settings
            </Link>
          </p>
          <Button
            type="button"
            disabled={saving}
            isLoading={saving}
            onClick={() => void patchOverlay({ commerce: state.commerce })}
          >
            Save shipping
          </Button>
        </div>
      )}

      {activeTab === 'seo' && (
        <div className="mt-4 text-sm text-[var(--muted)]">
          <p>Per-page titles, descriptions, and previews are in the SEO hub.</p>
          <Link href="/owner?tab=seo" className="font-medium text-[var(--accent)] underline">
            Open SEO settings
          </Link>
        </div>
      )}

      {activeTab === 'extras' && (
        <div className="mt-4 space-y-3">
          <Input
            label="Announcement bar"
            value={state.storefront.announcementText || ''}
            onChange={(e) =>
              setState((s) =>
                s
                  ? {
                      ...s,
                      storefront: { ...s.storefront, announcementText: e.target.value },
                    }
                  : s
              )
            }
          />
          <Input
            label="Contact hours"
            value={state.storefront.contactHours || ''}
            onChange={(e) =>
              setState((s) =>
                s
                  ? {
                      ...s,
                      storefront: { ...s.storefront, contactHours: e.target.value },
                    }
                  : s
              )
            }
          />
          <Input
            label="Contact response time note"
            value={state.storefront.contactResponseNote || ''}
            onChange={(e) =>
              setState((s) =>
                s
                  ? {
                      ...s,
                      storefront: { ...s.storefront, contactResponseNote: e.target.value },
                    }
                  : s
              )
            }
          />
          <Textarea
            label="Product trust notes (one per line)"
            rows={3}
            value={state.storefront.trustNotes || ''}
            onChange={(e) =>
              setState((s) =>
                s
                  ? {
                      ...s,
                      storefront: { ...s.storefront, trustNotes: e.target.value },
                    }
                  : s
              )
            }
          />
          <Input
            label="Cal.com booking link"
            value={state.integrations.calcomUrl || ''}
            onChange={(e) =>
              setState((s) =>
                s
                  ? {
                      ...s,
                      integrations: { ...s.integrations, calcomUrl: e.target.value },
                    }
                  : s
              )
            }
          />
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-[var(--foreground)]">Newsletter</span>
            <select
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
              value={state.integrations.newsletterProvider || 'none'}
              onChange={(e) =>
                setState((s) =>
                  s
                    ? {
                        ...s,
                        integrations: {
                          ...s.integrations,
                          newsletterProvider: e.target.value,
                        },
                      }
                    : s
                )
              }
            >
              <option value="none">Disabled</option>
              <option value="backend">3pillars backend</option>
            </select>
          </label>
          <Button
            type="button"
            disabled={saving}
            isLoading={saving}
            onClick={() =>
              void patchOverlay({
                integrations: state.integrations,
                storefront: state.storefront,
              })
            }
          >
            Save extras
          </Button>
        </div>
      )}
    </OptionBox>
  );
}

function OptionBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
      {children}
    </div>
  );
}
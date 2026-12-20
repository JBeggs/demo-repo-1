'use client';

import { useState, useCallback } from 'react';
import {
  Send,
  Copy,
  Download,
  ExternalLink,
  Check,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileUpload } from '@/components/ui/file-upload';
import { cn } from '@/lib/utils';
import {
  buildFacebookShareUrl,
  buildTwitterShareUrl,
  buildLinkedInShareUrl,
  openShareWindow,
  openWhatsAppWithText,
  copyToClipboard,
  downloadImage,
  getPlatformName,
  getPlatformColor,
  supportsDirectShare,
} from '@/lib/share';
import type { SocialPlatform } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { AppImage } from '@/components/ui/app-image';

const platforms: { id: SocialPlatform; icon: React.ReactNode }[] = [
  {
    id: 'whatsapp',
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488" />
      </svg>
    ),
  },
  {
    id: 'facebook',
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    id: 'twitter',
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    id: 'linkedin',
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    id: 'instagram',
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12.017 0C8.396 0 8.106.013 6.879.072 5.65.131 4.78.333 4.025.63c-.79.306-1.459.717-2.126 1.384S.935 3.235.63 4.025C.333 4.78.131 5.65.072 6.88.013 8.106 0 8.396 0 12.017c0 3.62.013 3.91.072 5.137.059 1.23.261 2.1.558 2.855.306.79.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.755.297 1.625.499 2.855.558 1.227.059 1.517.072 5.137.072 3.621 0 3.91-.013 5.138-.072 1.229-.059 2.1-.261 2.854-.558.79-.305 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.755.499-1.625.558-2.855.059-1.227.072-1.517.072-5.137 0-3.621-.013-3.911-.072-5.138-.059-1.23-.262-2.1-.558-2.855-.305-.79-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.755-.297-1.625-.499-2.855-.558C15.779.013 15.489 0 11.869 0h.148zm-.883 2.164h.883c3.567 0 3.991.014 5.199.071 1.117.051 1.724.238 2.128.395.535.208.916.457 1.317.858.401.401.65.782.858 1.317.157.404.344 1.011.395 2.128.057 1.208.07 1.632.07 5.199s-.013 3.991-.07 5.199c-.051 1.117-.238 1.724-.395 2.128-.208.535-.457.916-.858 1.317-.401.401-.782.65-1.317.858-.404.157-1.011.344-2.128.395-1.208.057-1.632.07-5.199.07s-3.991-.013-5.199-.07c-1.117-.051-1.724-.238-2.128-.395-.535-.208-.916-.457-1.317-.858-.401-.401-.65-.782-.858-1.317-.157-.404-.344-1.011-.395-2.128-.057-1.208-.07-1.632-.07-5.199s.013-3.991.07-5.199c.051-1.117.238-1.724.395-2.128.208-.535.457-.916.858-1.317.401-.401.782-.65 1.317-.858.404-.157 1.011-.344 2.128-.395 1.057-.05 1.467-.063 3.604-.065v.003zm7.148 1.994c-.79 0-1.432.642-1.432 1.432 0 .79.642 1.432 1.432 1.432.79 0 1.432-.642 1.432-1.432 0-.79-.642-1.432-1.432-1.432zM12.017 5.838a6.179 6.179 0 100 12.358 6.179 6.179 0 000-12.358zM12.017 8A4.017 4.017 0 1112.017 16.034 4.017 4.017 0 0112.017 8z" />
      </svg>
    ),
  },
  {
    id: 'youtube',
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
];

export default function ComposerPage() {
  const { company } = useAuth();
  const [content, setContent] = useState('');
  const [link, setLink] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<Set<SocialPlatform>>(new Set());
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [shareStatus, setShareStatus] = useState<Record<SocialPlatform, 'idle' | 'sharing' | 'done' | 'error'>>({
    whatsapp: 'idle',
    facebook: 'idle',
    twitter: 'idle',
    linkedin: 'idle',
    instagram: 'idle',
    youtube: 'idle',
  });

  const togglePlatform = (platform: SocialPlatform) => {
    setSelectedPlatforms((prev) => {
      const next = new Set(prev);
      if (next.has(platform)) {
        next.delete(platform);
      } else {
        next.add(platform);
      }
      return next;
    });
  };

  const handleImageSelect = useCallback((file: File) => {
    setImagePreview(URL.createObjectURL(file));
  }, []);

  const handleImageRemove = useCallback(() => {
    setImagePreview(null);
  }, []);

  const getShareText = () => {
    let text = content;
    if (link) {
      text += `\n\n${link}`;
    }
    return text;
  };

  const shareToWhatsApp = async () => {
    setShareStatus((prev) => ({ ...prev, whatsapp: 'sharing' }));
    try {
      openWhatsAppWithText(getShareText());
      setShareStatus((prev) => ({ ...prev, whatsapp: 'done' }));
    } catch {
      setShareStatus((prev) => ({ ...prev, whatsapp: 'error' }));
    }
  };

  const shareToFacebook = async () => {
    setShareStatus((prev) => ({ ...prev, facebook: 'sharing' }));
    try {
      const url = link || (typeof window !== 'undefined' ? window.location.origin : '');
      openShareWindow(buildFacebookShareUrl(url), 'facebook');
      setShareStatus((prev) => ({ ...prev, facebook: 'done' }));
    } catch {
      setShareStatus((prev) => ({ ...prev, facebook: 'error' }));
    }
  };

  const shareToTwitter = async () => {
    setShareStatus((prev) => ({ ...prev, twitter: 'sharing' }));
    try {
      openShareWindow(buildTwitterShareUrl(content, link), 'twitter');
      setShareStatus((prev) => ({ ...prev, twitter: 'done' }));
    } catch {
      setShareStatus((prev) => ({ ...prev, twitter: 'error' }));
    }
  };

  const shareToLinkedIn = async () => {
    setShareStatus((prev) => ({ ...prev, linkedin: 'sharing' }));
    try {
      const url = link || (typeof window !== 'undefined' ? window.location.origin : '');
      openShareWindow(buildLinkedInShareUrl(url), 'linkedin');
      setShareStatus((prev) => ({ ...prev, linkedin: 'done' }));
    } catch {
      setShareStatus((prev) => ({ ...prev, linkedin: 'error' }));
    }
  };

  const handleCopyCaption = async () => {
    const copied = await copyToClipboard(getShareText());
    if (copied) {
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2000);
    }
  };

  const handleDownloadImage = async () => {
    if (!imagePreview) return;
    try {
      await downloadImage(imagePreview, `${company?.slug || 'post'}-image.jpg`);
    } catch (error) {
      console.error('Failed to download image:', error);
    }
  };

  const shareToSelectedPlatforms = async () => {
    for (const platform of selectedPlatforms) {
      switch (platform) {
        case 'whatsapp':
          await shareToWhatsApp();
          break;
        case 'facebook':
          await shareToFacebook();
          break;
        case 'twitter':
          await shareToTwitter();
          break;
        case 'linkedin':
          await shareToLinkedIn();
          break;
        default:
          break;
      }
    }
  };

  const hasNonDirectPlatforms = Array.from(selectedPlatforms).some(
    (p) => !supportsDirectShare(p)
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Compose Post"
        description="Create once, share everywhere. Select platforms and compose your message."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Post Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                label="Message"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What do you want to share?"
                rows={6}
              />

              <Input
                label="Link (optional)"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://your-link.com"
                type="url"
              />

              <FileUpload
                label="Image (optional)"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                onFileSelect={handleImageSelect}
                preview={imagePreview}
                onRemove={handleImageRemove}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Select Platforms</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {platforms.map((platform) => {
                  const isSelected = selectedPlatforms.has(platform.id);
                  const status = shareStatus[platform.id];
                  return (
                    <button
                      key={platform.id}
                      type="button"
                      onClick={() => togglePlatform(platform.id)}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-xl p-4 transition-all',
                        isSelected
                          ? 'ring-2 ring-offset-2'
                          : 'border border-[var(--border)] hover:border-[var(--border)]'
                      )}
                      style={
                        isSelected
                          ? {
                              backgroundColor: `${getPlatformColor(platform.id)}15`,
                              borderColor: getPlatformColor(platform.id),
                              '--tw-ring-color': getPlatformColor(platform.id),
                            } as React.CSSProperties
                          : undefined
                      }
                    >
                      <div
                        className={cn('mb-2', isSelected ? '' : 'text-[var(--muted)]')}
                        style={isSelected ? { color: getPlatformColor(platform.id) } : undefined}
                      >
                        {platform.icon}
                      </div>
                      <span
                        className={cn(
                          'text-xs font-medium',
                          isSelected ? 'text-[var(--foreground)]' : 'text-[var(--muted)]'
                        )}
                      >
                        {getPlatformName(platform.id).split(' ')[0]}
                      </span>
                      {status === 'done' && (
                        <Check className="mt-1 h-3 w-3 text-green-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {hasNonDirectPlatforms && (
                <div className="mt-4 rounded-lg bg-yellow-50 p-4">
                  <p className="text-sm text-yellow-800">
                    <strong>Note:</strong> Instagram and YouTube don&apos;t support direct
                    sharing. We&apos;ll help you copy the caption and download the image
                    to upload manually.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {(selectedPlatforms.has('instagram') || selectedPlatforms.has('youtube')) && (
            <Card>
              <CardHeader>
                <CardTitle>Manual Upload Helper</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-[var(--muted)]">
                  Instagram and YouTube require manual uploads. Use these tools to prepare
                  your content:
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" onClick={handleCopyCaption}>
                    {copiedCaption ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" />
                        Copy Caption
                      </>
                    )}
                  </Button>
                  {imagePreview && (
                    <Button variant="outline" onClick={handleDownloadImage}>
                      <Download className="mr-2 h-4 w-4" />
                      Download Image
                    </Button>
                  )}
                  {selectedPlatforms.has('instagram') && (
                    <Button
                      variant="outline"
                      onClick={() =>
                        window.open('https://www.instagram.com/', '_blank')
                      }
                    >
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Open Instagram
                    </Button>
                  )}
                  {selectedPlatforms.has('youtube') && (
                    <Button
                      variant="outline"
                      onClick={() =>
                        window.open('https://studio.youtube.com/', '_blank')
                      }
                    >
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Open YouTube Studio
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Preview</CardTitle>
            </CardHeader>
            <CardContent>
              {imagePreview && (
                <div className="relative mb-4 aspect-video w-full overflow-hidden rounded-lg">
                  <AppImage src={imagePreview} alt="Preview" fill className="object-cover" />
                </div>
              )}
              <div className="rounded-lg bg-[var(--accent-soft)] p-4">
                <p className="whitespace-pre-wrap text-sm text-[var(--foreground)]">
                  {content || 'Your message will appear here...'}
                </p>
                {link && (
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 block text-sm text-blue-600 hover:underline"
                  >
                    {link}
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-6">
              <Button
                className="w-full"
                size="lg"
                disabled={!content || selectedPlatforms.size === 0}
                onClick={shareToSelectedPlatforms}
              >
                <Send className="mr-2 h-4 w-4" />
                Share to {selectedPlatforms.size} Platform
                {selectedPlatforms.size !== 1 ? 's' : ''}
              </Button>
              <p className="mt-3 text-center text-xs text-[var(--muted)]">
                Each platform will open in a new window
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Coming Soon</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg bg-blue-50 p-3">
                <p className="text-sm text-blue-800">
                  <strong>Automatic Publishing:</strong> Schedule posts to be published
                  automatically via the backend&apos;s LinkedIn and Meta connectors.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

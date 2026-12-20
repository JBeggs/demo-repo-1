import type { SocialPlatform } from './types';

export function isMobileDevice(userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : ''): boolean {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent);
}

export function buildWhatsAppShareUrl(message: string, userAgent?: string): string {
  const text = encodeURIComponent(message);
  if (isMobileDevice(userAgent)) {
    return `whatsapp://send?text=${text}`;
  }
  return `https://wa.me/?text=${text}`;
}

export function buildFacebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function buildTwitterShareUrl(text: string, url?: string): string {
  const params = new URLSearchParams();
  params.set('text', text);
  if (url) params.set('url', url);
  return `https://twitter.com/intent/tweet?${params.toString()}`;
}

export function buildLinkedInShareUrl(url: string): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
}

export function buildEmailShareUrl(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function openWhatsAppWithText(message: string): void {
  if (typeof window === 'undefined') return;

  const url = buildWhatsAppShareUrl(message);

  if (isMobileDevice()) {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return;
  }

  window.open(url, '_blank', 'noopener,noreferrer');
}

export function openShareWindow(url: string, name = 'share'): void {
  if (typeof window === 'undefined') return;
  window.open(url, name, 'width=600,height=400,noopener,noreferrer');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined' || !navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function downloadImage(imageUrl: string, filename: string): Promise<void> {
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Failed to download image:', error);
    throw error;
  }
}

export async function shareWithWebShareApi(data: {
  title?: string;
  text?: string;
  url?: string;
  files?: File[];
}): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('share' in navigator)) {
    return false;
  }

  try {
    const shareData: ShareData = {
      title: data.title,
      text: data.text,
      url: data.url,
    };

    if (data.files?.length && navigator.canShare?.({ files: data.files })) {
      shareData.files = data.files;
    }

    if (navigator.canShare && !navigator.canShare(shareData)) {
      return false;
    }

    await navigator.share(shareData);
    return true;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return true;
    }
    return false;
  }
}

export function getPlatformShareUrl(
  platform: SocialPlatform,
  options: { text: string; url?: string; title?: string }
): string | null {
  const { text, url } = options;

  switch (platform) {
    case 'whatsapp':
      return buildWhatsAppShareUrl(url ? `${text}\n\n${url}` : text);
    case 'facebook':
      return url ? buildFacebookShareUrl(url) : null;
    case 'twitter':
      return buildTwitterShareUrl(text, url);
    case 'linkedin':
      return url ? buildLinkedInShareUrl(url) : null;
    case 'instagram':
      return null;
    case 'youtube':
      return null;
    default:
      return null;
  }
}

export function getPlatformName(platform: SocialPlatform): string {
  const names: Record<SocialPlatform, string> = {
    whatsapp: 'WhatsApp',
    facebook: 'Facebook',
    twitter: 'X (Twitter)',
    linkedin: 'LinkedIn',
    instagram: 'Instagram',
    youtube: 'YouTube',
  };
  return names[platform];
}

export function getPlatformColor(platform: SocialPlatform): string {
  const colors: Record<SocialPlatform, string> = {
    whatsapp: '#25D366',
    facebook: '#1877F2',
    twitter: '#000000',
    linkedin: '#0A66C2',
    instagram: '#E4405F',
    youtube: '#FF0000',
  };
  return colors[platform];
}

export function supportsDirectShare(platform: SocialPlatform): boolean {
  return ['whatsapp', 'facebook', 'twitter', 'linkedin'].includes(platform);
}

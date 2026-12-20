import { mockApiEnabled } from './mock-backend';
import {
  AiImageGenerationError,
  classifyImageProviderFailure,
  classifyImageThrownError,
} from './ai-image-errors';
import { BANNER_TARGET_HEIGHT, BANNER_TARGET_WIDTH } from '@/lib/brand-image-spec';
import {
  formatOwnerBannerNotesForPrompt,
  formatOwnerLogoNotesForPrompt,
} from '@/lib/onboarding/logo-generation-notes';

/** @deprecated use AiImageGenerationError */
export class AiImageModelError extends AiImageGenerationError {
  constructor(message: string) {
    super('image_provider_error', message);
    this.name = 'AiImageModelError';
  }
}

function placeholderSvgDataUrl(label: string, w: number, h: number, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="100%" height="100%" fill="${color}"/>
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="24">${label}</text>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

const IMAGE_FETCH_TIMEOUT_MS = 120_000;

export async function generateOnboardingBrandImages(params: {
  kind: 'logo' | 'banner';
  businessName: string;
  whatYouSell: string;
  brandColor?: string;
  ownerLogoNotes?: string;
  ownerBannerNotes?: string;
  count?: number;
}): Promise<string[]> {
  const count = params.count ?? 3;
  const color = params.brandColor || '#4F46E5';

  if (mockApiEnabled()) {
    const w = params.kind === 'logo' ? 512 : BANNER_TARGET_WIDTH;
    const h = params.kind === 'logo' ? 512 : BANNER_TARGET_HEIGHT;
    return Array.from({ length: count }, (_, i) =>
      placeholderSvgDataUrl(`${params.businessName} ${i + 1}`, w, h, color)
    );
  }

  if (!process.env.AI_API_KEY) {
    throw new AiImageGenerationError(
      'image_api_key_missing',
      'AI_API_KEY is not configured'
    );
  }

  const model = process.env.AI_IMAGE_MODEL || 'gemini-2.5-flash-image';
  const baseUrl =
    process.env.AI_BASE_URL ||
    'https://generativelanguage.googleapis.com/v1beta/openai/';
  const logoNotes = formatOwnerLogoNotesForPrompt(params.ownerLogoNotes);
  const bannerNotes = formatOwnerBannerNotesForPrompt(params.ownerBannerNotes);
  const prompt =
    params.kind === 'logo'
      ? `Simple flat logo icon for "${params.businessName}", a business that sells ${params.whatYouSell}. Brand colour ${color}. White or transparent-friendly background, no text watermark.${logoNotes ? ` ${logoNotes}` : ''}`
      : `Wide hero banner for "${params.businessName}" (${params.whatYouSell}). Brand colour ${color}, clean modern small-business website header, no embedded text logo.${bannerNotes ? ` ${bannerNotes}` : ''}`;

  try {
    const res = await fetch(`${baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        prompt,
        n: count,
        size: params.kind === 'logo' ? '512x512' : `${BANNER_TARGET_WIDTH}x${BANNER_TARGET_HEIGHT}`,
        response_format: 'b64_json',
      }),
      signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS),
    });

    const bodyText = await res.text();
    if (!res.ok) {
      throw classifyImageProviderFailure(res.status, bodyText);
    }

    const data = JSON.parse(bodyText) as {
      data?: { b64_json?: string; url?: string }[];
    };
    const items = data.data || [];
    if (!items.length) {
      throw new AiImageGenerationError('image_provider_error', 'No images returned');
    }

    return items.map((item) => {
      if (item.b64_json) return `data:image/png;base64,${item.b64_json}`;
      if (item.url) return item.url;
      return placeholderSvgDataUrl(params.businessName, 512, 512, color);
    });
  } catch (err) {
    throw classifyImageThrownError(err);
  }
}
import { NextResponse } from 'next/server';
import { generateBrandFaviconSet } from '@/lib/server/brand-favicon';
import { apiRouteErrorResponse } from '@/lib/server/api-route-error-response';

function parseDataUrl(dataUrl: string): Buffer | null {
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return null;
  return Buffer.from(m[2], 'base64');
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      logoDataUrl?: string;
      brandColor?: string;
      siteName?: string;
    };
    if (!body.logoDataUrl?.startsWith('data:image')) {
      return NextResponse.json({ error: 'logoDataUrl required' }, { status: 400 });
    }
    const logoBuffer = parseDataUrl(body.logoDataUrl);
    if (!logoBuffer) {
      return NextResponse.json({ error: 'Invalid logo image' }, { status: 400 });
    }
    const result = await generateBrandFaviconSet({
      logoBuffer,
      brandColor: body.brandColor || '#2563EB',
      siteName: body.siteName?.trim() || 'Site',
    });
    const icon32DataUrl = `data:image/png;base64,${result.icon32Png.toString('base64')}`;
    return NextResponse.json({ icon32DataUrl });
  } catch (e) {
    return apiRouteErrorResponse(e, {
      status: 500,
      code: 'favicon_preview_failed',
      userMessage: 'Favicon preview failed',
    });
  }
}
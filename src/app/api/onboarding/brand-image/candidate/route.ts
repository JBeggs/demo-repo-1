import { NextResponse } from 'next/server';
import { verifyBrandImageCandidateSig } from '@/lib/server/brand-image-candidate-sign';
import { readBrandImageCandidateBytes } from '@/lib/server/brand-image-candidate-store';
import sharp from 'sharp';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const setId = url.searchParams.get('set')?.trim() || '';
  const indexRaw = url.searchParams.get('i');
  const variant = url.searchParams.get('v') === 'full' ? 'full' : 'thumb';
  const sig = url.searchParams.get('sig')?.trim() || '';
  const index = Number(indexRaw);

  if (!setId || !Number.isFinite(index) || index < 0 || index > 8) {
    return new NextResponse('Not found', { status: 404 });
  }
  if (!verifyBrandImageCandidateSig(setId, index, variant, sig)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  const bytes = await readBrandImageCandidateBytes(setId, index, variant);
  if (!bytes) {
    return new NextResponse('Not found', { status: 404 });
  }

  let contentType = variant === 'thumb' ? 'image/webp' : 'application/octet-stream';
  if (variant === 'full') {
    try {
      const meta = await sharp(bytes).metadata();
      if (meta.format) contentType = `image/${meta.format}`;
    } catch {
      contentType = 'image/png';
    }
  }
  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
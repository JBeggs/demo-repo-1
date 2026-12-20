import { NextResponse } from 'next/server';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';
import { validateImageUploadFromRequest } from '@/lib/server/validate-image-upload';

const PATH = '/api/test/e2e/product-image-upload';

export async function POST(request: Request) {
  if (!e2eTestRoutesAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const form = await request.formData();
  const file = form.get('file');
  const checked = validateImageUploadFromRequest(file);
  if (!checked.ok) {
    const code = checked.status === 413 ? 'FILE_TOO_LARGE' : 'INVALID_IMAGE_FORMAT';
    return NextResponse.json(
      {
        success: false,
        error: { code, message: checked.error },
        debugError: checked.debugError,
        showDebugErrors: checked.showDebugErrors,
      },
      { status: checked.status }
    );
  }
  const id = `e2e-mock-img-${Date.now()}`;
  const url = `https://placehold.co/600x600/png?text=${encodeURIComponent(checked.fileName.slice(0, 12))}`;
  return NextResponse.json({ id, url, thumbnail_url: url });
}
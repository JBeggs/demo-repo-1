import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  IMAGE_UPLOAD_MAX_BYTES,
  isAllowedImageUploadDataUrl,
  partitionImageUploadFiles,
  validateImageUploadFile,
} from './image-upload-policy';
import { imageUploadRejectAlertMessage } from '@/lib/i18n/image-upload-messages';

describe('image-upload-policy', () => {
  it('uses exact 5 MiB byte limit (matches backend IMAGE_UPLOAD_MAX_BYTES)', () => {
    assert.equal(IMAGE_UPLOAD_MAX_BYTES, 5 * 1024 * 1024);
    assert.equal(IMAGE_UPLOAD_MAX_BYTES, 5_242_880);
    assert.notEqual(IMAGE_UPLOAD_MAX_BYTES, 5_000_000);
  });
  it('accepts jpeg png webp svg by mime and extension', () => {
    for (const name of ['a.jpg', 'b.PNG', 'c.webp', 'd.svg']) {
      const mime =
        name.endsWith('.svg')
          ? 'image/svg+xml'
          : name.toLowerCase().endsWith('.webp')
            ? 'image/webp'
            : name.toLowerCase().endsWith('.png')
              ? 'image/png'
              : 'image/jpeg';
      assert.equal(validateImageUploadFile({ name, type: mime, size: 100 }).ok, true);
    }
  });

  it('rejects gif and heic', () => {
    assert.equal(
      validateImageUploadFile({ name: 'x.gif', type: 'image/gif', size: 10 }).ok,
      false
    );
    assert.equal(
      validateImageUploadFile({ name: 'photo.heic', type: 'image/heic', size: 10 }).ok,
      false
    );
  });

  it('rejects over 5 MB', () => {
    const r = validateImageUploadFile({
      name: 'big.png',
      type: 'image/png',
      size: IMAGE_UPLOAD_MAX_BYTES + 1,
    });
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.reason, 'size');
  });

  it('rejects mime/extension mismatch', () => {
    assert.equal(
      validateImageUploadFile({ name: 'photo.heic', type: 'image/png', size: 10 }).ok,
      false
    );
  });

  it('partitions multi-file picks', () => {
    const good = new File(['x'], 'ok.png', { type: 'image/png' });
    const bad = new File(['y'], 'nope.gif', { type: 'image/gif' });
    const { accepted, rejected } = partitionImageUploadFiles([good, bad]);
    assert.equal(accepted.length, 1);
    assert.equal(rejected.length, 1);
  });

  it('allows data URLs for allowed mimes only', () => {
    assert.equal(isAllowedImageUploadDataUrl('data:image/png;base64,abcd'), true);
    assert.equal(isAllowedImageUploadDataUrl('data:image/gif;base64,abcd'), false);
  });

  it('formats user-facing reject copy', () => {
    const msg = imageUploadRejectAlertMessage('banner.png', 'size', 7.2 * 1024 * 1024, 'en');
    assert.match(msg, /banner\.png/);
    assert.match(msg, /5 MB/);
  });
});
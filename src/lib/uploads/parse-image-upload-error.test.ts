import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  imageUploadInlineErrorMessage,
  parseEcommerceImageUploadError,
  parseNewsMediaUploadError,
} from './parse-image-upload-error';

describe('parse-image-upload-error', () => {
  it('parses ecommerce 413 body', () => {
    const body = {
      success: false,
      error: { code: 'FILE_TOO_LARGE', message: 'File size exceeds 5MB limit' },
    };
    assert.equal(parseEcommerceImageUploadError(body), 'File size exceeds 5MB limit');
  });

  it('parses ecommerce 415 body', () => {
    const body = {
      success: false,
      error: {
        code: 'INVALID_IMAGE_FORMAT',
        message: 'Invalid image format. Allowed: image/jpeg, image/png',
      },
    };
    assert.equal(parseEcommerceImageUploadError(body), 'Invalid image format. Allowed: image/jpeg, image/png');
  });

  it('parses news media detail string', () => {
    assert.equal(
      parseNewsMediaUploadError({ detail: 'SVG rejected (not sanitized)' }),
      'SVG rejected (not sanitized)'
    );
  });

  it('parses news media detail array', () => {
    assert.equal(parseNewsMediaUploadError({ detail: ['File too large.'] }), 'File too large.');
  });

  it('inline message prefers ecommerce shape on product endpoint', () => {
    const err = {
      message: 'Backend returned 415 for /v1/products/images/upload/.',
      endpoint: '/v1/products/images/upload/',
      data: { success: false, error: { code: 'UNSAFE_SVG', message: 'rejected (not sanitized)' } },
    };
    assert.equal(imageUploadInlineErrorMessage(err), 'rejected (not sanitized)');
  });

  it('inline message prefers news detail on media endpoint', () => {
    const err = {
      message: 'Backend returned 415 for /news/media/.',
      endpoint: '/news/media/',
      data: { detail: 'Upload size exceeded.' },
    };
    assert.equal(imageUploadInlineErrorMessage(err), 'Upload size exceeded.');
  });
});
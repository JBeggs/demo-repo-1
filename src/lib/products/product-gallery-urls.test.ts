import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_PRODUCT_GALLERY_IMAGES,
  primaryProductListImage,
  productGalleryImageUrls,
} from './product-gallery-urls';

describe('product gallery urls', () => {
  it('puts primary image first and dedupes extras', () => {
    const urls = productGalleryImageUrls({
      image: 'https://cdn.example/a.jpg',
      images: ['https://cdn.example/b.jpg', 'https://cdn.example/a.jpg'],
    });
    assert.deepEqual(urls, [
      'https://cdn.example/a.jpg',
      'https://cdn.example/b.jpg',
    ]);
  });

  it('caps gallery length', () => {
    const urls = productGalleryImageUrls({
      image: 'https://cdn.example/0.jpg',
      images: [1, 2, 3, 4, 5, 6].map((n) => `https://cdn.example/${n}.jpg`),
    });
    assert.equal(urls.length, MAX_PRODUCT_GALLERY_IMAGES);
  });

  it('uses thumbnail for list when present', () => {
    assert.equal(
      primaryProductListImage({
        image: 'https://cdn.example/a.jpg',
        image_thumbnail: 'https://cdn.example/a-thumb.jpg',
        images: [],
      }),
      'https://cdn.example/a-thumb.jpg'
    );
  });
});
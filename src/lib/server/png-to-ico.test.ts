import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pngBuffersToIco, parseIcoEmbeddedPngs } from './png-to-ico';

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

describe('png-to-ico', () => {
  it('embeds PNGs for 16, 32, 48', () => {
    const ico = pngBuffersToIco([
      { size: 16, data: tinyPng },
      { size: 32, data: tinyPng },
      { size: 48, data: tinyPng },
    ]);
    const parsed = parseIcoEmbeddedPngs(ico);
    assert.deepEqual(parsed.sizes, [16, 32, 48]);
    assert.equal(parsed.validPng.every(Boolean), true);
  });
});

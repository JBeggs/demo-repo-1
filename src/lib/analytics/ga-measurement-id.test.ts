import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isValidGa4MeasurementId, normalizeGa4MeasurementId } from './ga-measurement-id';

describe('GA4 measurement ID', () => {
  it('accepts G- prefixed IDs', () => {
    assert.equal(isValidGa4MeasurementId('G-ABC123XYZ'), true);
    assert.equal(normalizeGa4MeasurementId('G-ABC123XYZ'), 'G-ABC123XYZ');
  });

  it('rejects invalid formats', () => {
    assert.equal(isValidGa4MeasurementId('UA-123'), false);
    assert.equal(normalizeGa4MeasurementId('bad'), undefined);
  });
});
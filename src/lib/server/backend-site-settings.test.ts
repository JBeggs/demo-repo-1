import assert from 'node:assert/strict';
import { describe, it, before, after } from 'node:test';
import {
  loadOwnerOverlayFromBackend,
  ownerOverlayRouteError,
  saveOwnerOverlayToBackend,
  BACKEND_NEWS_SITE_SETTINGS_PATH,
} from './backend-site-settings';
import { backendHttpErrorMessage } from './backend-http';
import { BackendApiError } from './backend-api-error';

describe('backend site settings overlay', () => {
  const prevMock = process.env.MOCK_API;

  before(() => {
    process.env.MOCK_API = '1';
  });

  after(() => {
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
  });

  it('round-trips owner overlay in mock backend', async () => {
    const companyId = '00000000-0000-4000-8000-000000000101';
    await saveOwnerOverlayToBackend({
      accessToken: 'mock-access',
      companyId,
      overlay: { featureConsent: { newsletter_signup: true } },
    });
    const loaded = await loadOwnerOverlayFromBackend(companyId);
    assert.equal(loaded?.featureConsent?.newsletter_signup, true);
    assert.ok(loaded?.version);
  });

  it('formats save errors for owners', () => {
    assert.equal(
      backendHttpErrorMessage(403, BACKEND_NEWS_SITE_SETTINGS_PATH),
      'Backend returned 403 for /news/site-settings/.'
    );
  });

  it('maps backend load/save failures to upstream HTTP status', () => {
    const err = new Error(backendHttpErrorMessage(401, BACKEND_NEWS_SITE_SETTINGS_PATH));
    const mapped = ownerOverlayRouteError(err);
    assert.equal(mapped.status, 401);
    assert.equal(mapped.error, 'Backend returned 401 for /news/site-settings/.');
  });

  it('maps BackendApiError upstream to status and message', () => {
    const mapped = ownerOverlayRouteError(
      new BackendApiError({
        userMessage: 'ignored',
        status: 502,
        upstream: {
          method: 'GET',
          path: BACKEND_NEWS_SITE_SETTINGS_PATH,
          httpStatus: 401,
          responseBody: null,
        },
      })
    );
    assert.equal(mapped.status, 401);
    assert.equal(mapped.error, 'Backend returned 401 for /news/site-settings/.');
  });
});
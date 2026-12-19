import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SITE_RESET_OWNER_ONLY_USER_MESSAGE,
  siteResetUserFacingError,
} from './site-reset-errors';

describe('siteResetUserFacingError', () => {
  it('maps 403 to owner-only copy', () => {
    assert.equal(
      siteResetUserFacingError(403, 'Backend returned 403 for /v1/admin/tasks/owner/: Forbidden'),
      SITE_RESET_OWNER_ONLY_USER_MESSAGE
    );
  });
});

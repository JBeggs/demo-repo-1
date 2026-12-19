import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeRegistrationEmailCheck } from './backend-server';
import { registrationDuplicateField } from './backend-api-error';

describe('normalizeRegistrationEmailCheck', () => {
  it('treats available status as not registered', () => {
    assert.deepEqual(normalizeRegistrationEmailCheck({ status: 'available' }), {
      registered: false,
      status: 'available',
    });
  });

  it('does not treat unknown status as registered', () => {
    assert.deepEqual(normalizeRegistrationEmailCheck({ status: 'weird' }), {
      registered: false,
      status: 'weird',
    });
  });

  it('treats existing_can_link as registered', () => {
    assert.deepEqual(normalizeRegistrationEmailCheck({ status: 'existing_can_link' }), {
      registered: true,
      status: 'existing_can_link',
    });
  });
});

describe('registrationDuplicateField', () => {
  it('detects email field duplicates only for email_already_registered mapping', () => {
    assert.equal(
      registrationDuplicateField({ error: { email: ['already registered'] } }),
      'email'
    );
    assert.equal(
      registrationDuplicateField({ error: { username: ['already exists'] } }),
      'username'
    );
    assert.equal(registrationDuplicateField({ error: 'Username already exists' }), null);
  });
});
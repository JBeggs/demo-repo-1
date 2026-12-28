import { createHash, randomBytes } from 'node:crypto';
import type { SocialProviderId } from './social-auth-types';

export function socialProviderUsesPkce(provider: SocialProviderId): boolean {
  return provider === 'google' || provider === 'microsoft';
}

export function createPkcePair(): { code_verifier: string; code_challenge: string } {
  const code_verifier = randomBytes(32).toString('base64url');
  const code_challenge = createHash('sha256').update(code_verifier).digest('base64url');
  return { code_verifier, code_challenge };
}

export function createOAuthState(): string {
  return randomBytes(24).toString('base64url');
}
export const SOCIAL_PROVIDER_IDS = [
  'google',
  'facebook',
  'linkedin',
  'microsoft',
  'apple',
] as const;

export type SocialProviderId = (typeof SOCIAL_PROVIDER_IDS)[number];

export function isSocialProviderId(value: string): value is SocialProviderId {
  return (SOCIAL_PROVIDER_IDS as readonly string[]).includes(value);
}

export type SocialProviderMeta = {
  id: SocialProviderId;
  name: string;
  authorize_url: string;
  client_id: string;
  scope: string;
};

export type SocialVerifyResult = {
  provider: SocialProviderId;
  email: string;
  email_verified: boolean;
  first_name: string;
  last_name: string;
  email_exists: boolean;
  social_proof_token: string;
};

export type SocialSessionPublic = {
  provider: SocialProviderId;
  provider_name: string;
  first_name: string;
  last_name: string;
  email: string;
  email_exists: boolean;
  has_proof: true;
};

export type SocialOAuthPendingCookie = {
  state: string;
  provider: SocialProviderId;
  code_verifier?: string;
  exp: number;
};

export type SocialSessionCookie = {
  provider: SocialProviderId;
  provider_name: string;
  email: string;
  email_verified: boolean;
  first_name: string;
  last_name: string;
  email_exists: boolean;
  social_proof_token: string;
  exp: number;
};
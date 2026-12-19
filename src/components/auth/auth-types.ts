export type AuthBranding = {
  hasSite: boolean;
  name: string | null;
  logoUrl: string | null;
  brandColor: string;
};

export const NEUTRAL_AUTH_BRANDING: AuthBranding = {
  hasSite: false,
  name: null,
  logoUrl: null,
  brandColor: '#4F46E5',
};

export const AUTH_BRANDING_FALLBACK = NEUTRAL_AUTH_BRANDING;
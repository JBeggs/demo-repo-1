import type { OnboardingAddressParts, AddressCollectField } from './types';

export const ONLINE_ONLY_ADDRESS_OPTION = 'Online only, no street address';
export const ONLINE_ONLY_ADDRESS_LINE = 'Online only — no street address';
export const ADDRESS_SKIP_OPTION = 'Skip';

const POSTAL_CODE_RE = /\b(\d{4})\b/;

/** Title-case locality names for display (e.g. pretoria → Pretoria). */
export function titleCaseLocality(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;
  return trimmed.replace(
    /\S+/g,
    (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  );
}

export function parseAddressBlob(text: string): Partial<OnboardingAddressParts> {
  const cleaned = text.trim();
  if (!cleaned) return {};

  const segments = cleaned
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) return {};

  const parts: Partial<OnboardingAddressParts> = {};

  if (segments.length === 1) {
    const only = segments[0];
    if (/^\d{4}$/.test(only)) {
      parts.postalCode = only;
    } else {
      parts.street = only;
    }
    return parts;
  }

  let segs = [...segments];
  const last = segs[segs.length - 1];
  if (/^\d{4}$/.test(last)) {
    parts.postalCode = last;
    segs = segs.slice(0, -1);
  } else if (/^(za|south africa)$/i.test(last) && segs.length > 1) {
    segs = segs.slice(0, -1);
  }

  if (segs.length >= 3) {
    parts.street = segs[0];
    parts.suburb = segs[1];
    parts.city = segs.slice(2).join(', ');
  } else if (segs.length === 2) {
    parts.street = segs[0];
    parts.city = segs[1];
  } else if (segs.length === 1) {
    const one = segs[0];
    if (POSTAL_CODE_RE.test(one) && one.length <= 6) {
      parts.postalCode = one.match(POSTAL_CODE_RE)![1];
    } else {
      parts.street = one;
    }
  }

  return parts;
}

export function formatAddressLine(parts: OnboardingAddressParts): string {
  if (parts.onlineOnly) return ONLINE_ONLY_ADDRESS_LINE;
  const chunks = [parts.street, parts.suburb, parts.city, parts.postalCode].filter(
    (s) => s && s.trim()
  );
  return chunks.join(', ');
}

export function nextAddressField(parts: OnboardingAddressParts): AddressCollectField | null {
  if (parts.onlineOnly) return null;
  if (!parts.street?.trim()) return 'street';
  if (!parts.suburb?.trim() && !parts.suburbSkipped) return 'suburb';
  if (!parts.city?.trim()) return 'city';
  if (!parts.postalCode?.trim() && !parts.postalSkipped) return 'postal';
  return null;
}

export function isAddressComplete(state: {
  addressLine?: string;
  addressParts?: OnboardingAddressParts;
}): boolean {
  if (state.addressLine?.trim()) return true;
  const parts = state.addressParts;
  if (!parts) return false;
  if (parts.onlineOnly) return true;
  return nextAddressField(parts) === null;
}

function mergeDefined(
  base: OnboardingAddressParts,
  patch: Partial<OnboardingAddressParts>
): OnboardingAddressParts {
  const next = { ...base };
  if (patch.street?.trim()) next.street = patch.street.trim();
  if (patch.suburb?.trim()) next.suburb = patch.suburb.trim();
  if (patch.city?.trim()) next.city = patch.city.trim();
  if (patch.postalCode?.trim()) next.postalCode = patch.postalCode.trim();
  return next;
}

/** Apply free text while optionally targeting the field we just asked for. */
export function applyAddressInput(
  parts: OnboardingAddressParts,
  raw: string,
  activeField?: AddressCollectField
): OnboardingAddressParts {
  const text = raw.trim();
  if (!text) return parts;

  let next = { ...parts };

  if (activeField) {
    switch (activeField) {
      case 'street':
        next.street = text;
        break;
      case 'suburb':
        next.suburb = text;
        break;
      case 'city':
        next.city = titleCaseLocality(text);
        break;
      case 'postal': {
        const m = text.match(POSTAL_CODE_RE);
        next.postalCode = m ? m[1] : text;
        break;
      }
      default:
        break;
    }
    const bulk = parseAddressBlob(text);
    if (Object.keys(bulk).length > 1) {
      next = mergeDefined(next, bulk);
    }
    return next;
  }

  return mergeDefined(next, parseAddressBlob(text));
}

export function isOnlineOnlyAddressIntent(text: string, _chatLanguage?: string): boolean {
  return /online only/i.test(text.trim());
}

export function isAddressSkipIntent(text: string, _chatLanguage?: string): boolean {
  return /^\s*skip\b/i.test(text.trim());
}
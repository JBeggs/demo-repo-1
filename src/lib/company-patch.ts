import type { Company, CompanyUpdatePayload } from './types';

export type WizardFormFields = {
  name: string;
  description: string;
  email: string;
  phone: string;
  website: string;
  address_street: string;
  address_suburb: string;
  address_city: string;
  address_province: string;
  address_postal_code: string;
  brand_color: string;
};

const FIELD_LABELS: Record<keyof WizardFormFields, string> = {
  name: 'Company name',
  description: 'Description',
  email: 'Contact email',
  phone: 'Phone',
  website: 'Website',
  address_street: 'Street address',
  address_suburb: 'Suburb',
  address_city: 'City',
  address_province: 'Province',
  address_postal_code: 'Postal code',
  brand_color: 'Brand color',
};

export function companyToFormFields(company: Company | null | undefined): WizardFormFields {
  return {
    name: company?.name || '',
    description: company?.description || '',
    email: company?.email || '',
    phone: company?.phone || '',
    website: company?.website || '',
    address_street: company?.address_street || '',
    address_suburb: company?.address_suburb || '',
    address_city: company?.address_city || '',
    address_province: company?.address_province || '',
    address_postal_code: company?.address_postal_code || '',
    brand_color: company?.brand_color || '#3B82F6',
  };
}

export function summarizeCompanyChanges(
  baseline: WizardFormFields,
  current: WizardFormFields,
  options: {
    logoChanged: boolean;
    logoRemoved: boolean;
    logoLabel?: string;
  }
): { label: string; from: string; to: string }[] {
  const changes: { label: string; from: string; to: string }[] = [];

  (Object.keys(FIELD_LABELS) as (keyof WizardFormFields)[]).forEach((key) => {
    const before = (baseline[key] || '').trim();
    const after = (current[key] || '').trim();
    if (before !== after) {
      changes.push({
        label: FIELD_LABELS[key],
        from: before || '—',
        to: after || '—',
      });
    }
  });

  if (options.logoRemoved) {
    changes.push({ label: 'Logo', from: options.logoLabel || 'Current logo', to: 'Removed' });
  } else if (options.logoChanged) {
    changes.push({ label: 'Logo', from: options.logoLabel || 'Current logo', to: 'New image' });
  }

  return changes;
}

export function buildCompanyUpdatePayload(
  baseline: WizardFormFields,
  current: WizardFormFields,
  logoPatch?: { logo_id: string | null }
): CompanyUpdatePayload {
  const payload: CompanyUpdatePayload = {};

  (Object.keys(FIELD_LABELS) as (keyof WizardFormFields)[]).forEach((key) => {
    const before = (baseline[key] || '').trim();
    const after = (current[key] || '').trim();
    if (before !== after) {
      payload[key] = after;
    }
  });

  if (logoPatch) {
    payload.logo_id = logoPatch.logo_id;
  }

  return payload;
}
const GA4_MEASUREMENT_ID = /^G-[A-Z0-9]+$/;

export function isValidGa4MeasurementId(value: string | undefined | null): boolean {
  if (!value?.trim()) return true;
  return GA4_MEASUREMENT_ID.test(value.trim());
}

export function normalizeGa4MeasurementId(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return GA4_MEASUREMENT_ID.test(trimmed) ? trimmed : undefined;
}
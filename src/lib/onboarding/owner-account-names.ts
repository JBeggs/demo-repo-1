/**
 * One owner-account name part (first name or surname), asked as its own chat step.
 * Returns the trimmed value, or null when it is empty, too long, has no letter,
 * contains a digit, or looks like an email address.
 */
export function parseOwnerAccountName(raw: string): string | null {
  const value = raw.trim().replace(/\s+/g, ' ');
  if (!value || value.length > 60) return null;
  if (!/\p{L}/u.test(value)) return null;
  if (/[0-9@]/.test(value)) return null;
  return value;
}

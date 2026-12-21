import type { SiteBlueprint } from '@/lib/server/site-clone-analyzer';

export function buildClonePrompt(
  blueprint: SiteBlueprint,
  ownerNotes: string,
  companyId: string,
  companySlug: string
): string {
  const lines: string[] = [
    '# Site-Clone Build Brief',
    '',
    `Source URL: ${blueprint.url}`,
    `Page title: ${blueprint.title || '(none)'}`,
    `Meta description: ${blueprint.metaDescription || '(none)'}`,
    '',
    '## Navigation',
    blueprint.navItems.length
      ? blueprint.navItems.map((n) => `- ${n}`).join('\n')
      : '(none detected)',
    '',
    '## Headings / Content Structure',
    blueprint.headings.length
      ? blueprint.headings.map((h) => `${'#'.repeat(h.level)} ${h.text}`).join('\n')
      : '(none detected)',
    '',
    '## Visual Hints',
    `Colour palette: ${blueprint.colorHints.join(', ') || '(none detected)'}`,
    `Font families: ${blueprint.fontFamilies.join(', ') || '(none detected)'}`,
    `Layout: ${blueprint.layoutHints.join(', ') || '(none detected)'}`,
    '',
    '## Owner Notes',
    ownerNotes.trim() || '(no additional notes)',
    '',
    '## Tenant',
    `Company ID: ${companyId}`,
    `Company slug: ${companySlug}`,
    '',
    '## Instructions',
    'Update site-config.json and any relevant content files to reflect the structure,',
    'palette, navigation, headings, and copy outlined above, adapted for the owner\'s',
    'brand and onboarding answers in Owner Notes. Set site-config.json to',
    `{ "version": 1, "configured": true, "companyId": "${companyId}", "companySlug": "${companySlug}" }`,
    '(merge any other required site-config fields the repo expects).',
    'Preserve all technical plumbing. Create a PR with a clear summary of changes.',
  ];
  return lines.join('\n');
}
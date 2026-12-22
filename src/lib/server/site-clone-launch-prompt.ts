import type { SiteBlueprint } from '@/lib/server/site-clone-analyzer';

const MAX_PROMPT_CHARS = 90_000;
const MAX_BODY_CHARS_IN_PROMPT = 1_800;

function truncateForPrompt(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trim()}…`;
}

function formatPagesSection(blueprint: SiteBlueprint): string {
  const blocks: string[] = [];
  for (const page of blueprint.pages) {
    const lines = [
      `### ${page.path}`,
      `URL: ${page.url}`,
      `Title: ${page.title || '(none)'}`,
      `Meta: ${page.metaDescription || '(none)'}`,
    ];
    if (page.headings.length) {
      lines.push(
        'Headings:',
        ...page.headings.map((h) => `- ${'#'.repeat(h.level)} ${h.text}`)
      );
    }
    if (page.bodyText) {
      lines.push('Body:', truncateForPrompt(page.bodyText, MAX_BODY_CHARS_IN_PROMPT));
    }
    if (page.images.length) {
      lines.push(
        'Images:',
        ...page.images.map((img) => `- ${img.src}${img.alt ? ` (${img.alt})` : ''}`)
      );
    }
    blocks.push(lines.join('\n'));
  }
  return blocks.length ? blocks.join('\n\n') : '(no pages captured)';
}

function formatContactSection(blueprint: SiteBlueprint): string {
  const { emails, phones, socialLinks } = blueprint.contactInfo;
  const lines: string[] = [];
  lines.push(`Emails: ${emails.length ? emails.join(', ') : '(none detected)'}`);
  lines.push(`Phones: ${phones.length ? phones.join(', ') : '(none detected)'}`);
  lines.push(
    `Social links: ${socialLinks.length ? socialLinks.join(', ') : '(none detected)'}`
  );
  return lines.join('\n');
}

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
    `Pages crawled: ${blueprint.pages.length}`,
    `Page title (home): ${blueprint.title || '(none)'}`,
    `Meta description (home): ${blueprint.metaDescription || '(none)'}`,
    '',
    '## Navigation',
    blueprint.navItems.length
      ? blueprint.navItems.map((n) => `- ${n}`).join('\n')
      : '(none detected)',
    '',
    '## Headings / Content Structure (home)',
    blueprint.headings.length
      ? blueprint.headings.map((h) => `${'#'.repeat(h.level)} ${h.text}`).join('\n')
      : '(none detected)',
    '',
    '## Multi-page site content',
    formatPagesSection(blueprint),
    '',
    '## Contact & social (from crawled pages)',
    formatContactSection(blueprint),
    '',
  ];

  if (blueprint.crawlErrors.length) {
    lines.push(
      '## Sub-page crawl notes',
      ...blueprint.crawlErrors.map((e) => `- ${e.url}: ${e.message}`),
      ''
    );
  }

  lines.push(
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
    'palette, navigation, headings, and copy outlined above (including each crawled page),',
    'adapted for the owner\'s brand and onboarding answers in Owner Notes. Set site-config.json to',
    `{ "version": 1, "configured": true, "companyId": "${companyId}", "companySlug": "${companySlug}" }`,
    '(merge any other required site-config fields the repo expects).',
    'Preserve all technical plumbing. Create a PR with a clear summary of changes.'
  );

  let prompt = lines.join('\n');
  if (prompt.length > MAX_PROMPT_CHARS) {
    prompt = `${prompt.slice(0, MAX_PROMPT_CHARS).trim()}\n\n…(prompt truncated for size limits)`;
  }
  return prompt;
}
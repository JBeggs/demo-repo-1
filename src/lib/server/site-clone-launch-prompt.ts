import type { SiteBlueprint } from '@/lib/server/site-clone-analyzer';

const MAX_PROMPT_CHARS = 90_000;
const MAX_BODY_CHARS_IN_PROMPT = 1_800;

export type BuildClonePromptOptions = {
  /** When false, omit scraped copy/contact and instruct visual-only adaptation. Default: true. */
  includeSourceContent?: boolean;
};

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

function formatPagesStructureSection(blueprint: SiteBlueprint): string {
  const blocks: string[] = [];
  for (const page of blueprint.pages) {
    const lines = [`### ${page.path}`, `URL: ${page.url}`];
    if (page.headings.length) {
      lines.push(
        'Section headings (structure only — do not reuse as site copy):',
        ...page.headings.map((h) => `- ${'#'.repeat(h.level)} ${h.text}`)
      );
    } else {
      lines.push('Section headings: (none detected)');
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

function formatInstructionsSection(
  includeSourceContent: boolean,
  companyId: string,
  companySlug: string
): string[] {
  if (includeSourceContent) {
    return [
      '## Instructions',
      'Update site-config.json and any relevant content files to reflect the structure,',
      'palette, navigation, headings, and copy outlined above (including each crawled page),',
      "adapted for the owner's brand and onboarding answers in Owner Notes. Set site-config.json to",
      `{ "version": 1, "configured": true, "companyId": "${companyId}", "companySlug": "${companySlug}" }`,
      '(merge any other required site-config fields the repo expects).',
      'Preserve all technical plumbing. Create a PR with a clear summary of changes.',
    ];
  }

  return [
    '## Instructions',
    'This site already has its own content (from site-config.json and/or Owner Notes above).',
    'Apply ONLY the visual styling, layout, palette, typography, and section structure inspired by the source URL.',
    'Do NOT clone, import, or overwrite existing site content, marketing copy, product listings, contact details, or social links from the source website.',
    'Do not replace existing headings or body text with text scraped from the source site.',
    'You may adjust layout-related site-config fields (for example layout, headerVariant, footerVariant, brandColor, secondaryColor) to match the reference design; keep name, description, about, pageContent, productRefs, contact, and social fields unless Owner Notes explicitly request changes.',
    'Preserve all technical plumbing. Create a PR with a clear summary of changes.',
  ];
}

export function buildClonePrompt(
  blueprint: SiteBlueprint,
  ownerNotes: string,
  companyId: string,
  companySlug: string,
  options: BuildClonePromptOptions = {}
): string {
  const includeSourceContent = options.includeSourceContent !== false;

  const lines: string[] = [
    '# Site-Clone Build Brief',
    '',
    `Source URL: ${blueprint.url}`,
    `Pages crawled: ${blueprint.pages.length}`,
  ];

  if (includeSourceContent) {
    lines.push(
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
      ''
    );
  } else {
    lines.push(
      'Clone mode: visual and structural reference only (existing site content must be preserved).',
      '',
      '## Navigation structure',
      blueprint.navItems.length
        ? blueprint.navItems.map((n) => `- ${n}`).join('\n')
        : '(none detected)',
      '',
      '## Home section headings (structure only)',
      blueprint.headings.length
        ? blueprint.headings.map((h) => `${'#'.repeat(h.level)} ${h.text}`).join('\n')
        : '(none detected)',
      '',
      '## Page structure (no source copy)',
      formatPagesStructureSection(blueprint),
      ''
    );
  }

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
    ...formatInstructionsSection(includeSourceContent, companyId, companySlug)
  );

  let prompt = lines.join('\n');
  if (prompt.length > MAX_PROMPT_CHARS) {
    prompt = `${prompt.slice(0, MAX_PROMPT_CHARS).trim()}\n\n…(prompt truncated for size limits)`;
  }
  return prompt;
}
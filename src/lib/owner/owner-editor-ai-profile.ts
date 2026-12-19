import { OWNER_EDITOR_TABS, type OwnerEditorTabId } from './owner-editor-tabs';
import { OWNER_OPTIONS_HINT } from './owner-editor-options';

/** A suggestion chip in the AI section. "prefill" puts starter text in the box (the owner finishes it); "send" asks right away. */
export type OwnerAiChip = { label: string; text: string; mode: 'prefill' | 'send' };

export type OwnerEditorAiProfile = {
  /** Line under the AI section's divider. */
  intro: string;
  /** Shown in the chat box before the first message. */
  emptyHint: string;
  placeholder: string;
  /** Appended to every assistant reply (the app adds it, the model does not). */
  optionsHint: string;
  chips: OwnerAiChip[];
};

/** Sections whose AI section has its own prompt, chips and wording. */
export const OWNER_AI_CUSTOM_TABS = ['blog', 'seo', 'pages', 'payments'] as const;
export type OwnerAiCustomTab = (typeof OWNER_AI_CUSTOM_TABS)[number];

export function ownerTabHasCustomAi(tab: OwnerEditorTabId | string | undefined): tab is OwnerAiCustomTab {
  return (OWNER_AI_CUSTOM_TABS as readonly string[]).includes(tab ?? '');
}

const CUSTOM: Record<OwnerAiCustomTab, OwnerEditorAiProfile> = {
  blog: {
    intro:
      'AI for blog posts: it writes titles, drafts, excerpts and tags. You see the post and choose Draft or Publish before anything is saved.',
    emptyHint:
      'Tell me what the post is about, or start from a button above. I can write a full draft, suggest titles, write an excerpt, suggest tags or suggest a cover image.',
    placeholder: 'Describe the post you want, e.g. "a post about our winter opening hours"…',
    optionsHint: 'Pick a button above to start a post, or describe the post you want.',
    chips: [
      { label: 'Write a post', text: 'Write a blog post about ', mode: 'prefill' },
      { label: 'Title ideas', text: 'Give me 5 title ideas for a blog post about ', mode: 'prefill' },
      { label: 'Write an excerpt', text: 'Write a short excerpt (under 160 characters) for this post: ', mode: 'prefill' },
      { label: 'Suggest tags', text: 'Suggest tags for this post: ', mode: 'prefill' },
      { label: 'Cover image idea', text: 'Suggest a cover image for a blog post about ', mode: 'prefill' },
      { label: 'Welcome post', text: 'Add blog post: Welcome: Thanks for visiting our new site!', mode: 'send' },
    ],
  },
  seo: {
    intro:
      'AI for SEO: it checks your current titles and descriptions, and suggests better ones within search-result length limits. Suggestions are text to copy into the SEO fields above; nothing here changes your site.',
    emptyHint:
      'Ask me to check your SEO, or pick a page to write a title and description for. I will say which fields are missing, too short or too long.',
    placeholder: 'Ask about SEO, e.g. "write a meta description for my shop page"…',
    optionsHint: 'Copy a suggestion into the SEO fields above, then save.',
    chips: [
      { label: 'Check my SEO', text: 'Check my SEO and tell me which fields are missing or weak.', mode: 'send' },
      { label: 'Home title + description', text: 'Write a meta title and meta description for my home page.', mode: 'send' },
      { label: 'Page title + description', text: 'Write a meta title and meta description for my ', mode: 'prefill' },
      { label: 'Keyword ideas', text: 'Suggest keywords people might search for to find my business.', mode: 'send' },
      { label: 'Social share text', text: 'Write the text for when my home page is shared on social media (a title and a one-line description).', mode: 'send' },
    ],
  },
  pages: {
    intro:
      'AI for pages and heroes: it writes hero text, your About story and tagline, and drafts page outlines, page titles and section copy. Hero text is saved straight to your site; an About or tagline change shows a preview and deploys when you apply it.',
    emptyHint:
      'Ask for a hero heading and subline, a new About story, a page outline or the copy for one section. I use your business name, tagline and your site language, and I only use facts you give me.',
    placeholder: 'Ask about a page, e.g. "a warmer heading for my home page"…',
    optionsHint: 'Pick a button above, or tell me which page you want to work on.',
    chips: [
      { label: 'Hero heading + subline', text: 'Write a hero heading and subline for my ', mode: 'prefill' },
      { label: 'Hero image idea', text: 'Describe a hero image that would suit my business, as a short prompt I can give a photographer or an image tool.', mode: 'send' },
      { label: 'Rewrite About story', text: 'Rewrite my About story so it is warmer and clearer. Keep the facts the same.', mode: 'send' },
      { label: 'Tagline ideas', text: 'Give me 5 tagline ideas for my business, each under 60 characters.', mode: 'send' },
      { label: 'Page outline', text: 'Suggest an outline (the sections and what each one says) for my ', mode: 'prefill' },
      { label: 'Page title ideas', text: 'Give me 5 title ideas for my ', mode: 'prefill' },
      { label: 'Section copy', text: 'Write a short section for my page about: ', mode: 'prefill' },
    ],
  },
  payments: {
    intro:
      'AI for payments and shipping: plain explanations of the options and help with checkout and shipping wording. It never asks for or handles passwords, keys or card details.',
    emptyHint:
      'Ask what a payment or shipping option means, or for wording for your checkout, shipping and returns notes. Keys and secrets are never entered here.',
    placeholder: 'Ask about payments or shipping, e.g. "explain collection vs delivery"…',
    optionsHint: 'Change the settings with the controls above; I can only explain and suggest wording.',
    chips: [
      { label: 'Explain my options', text: 'Explain, in plain words, the payment and shipping options I have and who each suits.', mode: 'send' },
      { label: 'Shipping note wording', text: 'Write a short, friendly shipping note for my checkout page.', mode: 'send' },
      { label: 'Collection wording', text: 'Write a short note for customers who choose to collect their order.', mode: 'send' },
      { label: 'Returns wording', text: 'Write a short, clear returns note for my shop.', mode: 'send' },
      { label: 'Check my settings', text: 'Look at my current payment and shipping settings and point out anything customers might find confusing.', mode: 'send' },
    ],
  },
};

const GENERIC_INTRO = 'Changes that need a deploy show a preview before you apply.';

/** What the AI section shows and says for a section. Sections without their own profile keep the shared wording. */
export function ownerEditorAiProfile(tab: OwnerEditorTabId): OwnerEditorAiProfile {
  if (ownerTabHasCustomAi(tab)) return CUSTOM[tab];
  const label = OWNER_EDITOR_TABS.find((t) => t.id === tab)?.label ?? 'this section';
  return {
    intro: `AI request for ${label}. ${GENERIC_INTRO}`,
    emptyHint: OWNER_OPTIONS_HINT,
    placeholder: `Ask AI about ${label.toLowerCase()}…`,
    optionsHint: OWNER_OPTIONS_HINT,
    chips: [],
  };
}

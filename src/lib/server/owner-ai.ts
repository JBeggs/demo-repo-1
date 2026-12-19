import { aiConfigured, chatCompletion } from './ai-client';
import { ownerChangeSetSchema, type OwnerChangeSet } from './owner-change-schema';
import {
  ownerChangeSetJsonSchemaText,
  parseOwnerAssistantOutput,
  type OwnerAssistantParsed,
} from './owner-assistant-output';
import type { SiteConfig } from '@/lib/site-config';
import { ownerKeepOrReplaceSentence } from '@/lib/i18n/owner-assistant-copy';
import { OWNER_QUICK_ACTIONS, OWNER_NO_AI_HINT } from '@/lib/owner/owner-editor-options';
import { ownerEditorAiProfile, ownerTabHasCustomAi, type OwnerAiCustomTab } from '@/lib/owner/owner-editor-ai-profile';
import type { OwnerEditorTabId } from '@/lib/owner/owner-editor-tabs';
import { ownerTabNoAiList, ownerTabPrompt } from './owner-tab-prompts';
import type { AiEditReservation } from './ai-usage-store';

/**
 * Typed shorthand ("Add product: …", "about: …"). Sections with their own AI section only accept the shorthand that
 * belongs to them: the loose matching below would turn "write a post about spring" into an About-page change.
 */
function scriptedOwnerChange(message: string, customTab: OwnerAiCustomTab | null): OwnerChangeSet | null {
  if (customTab) return customTab === 'blog' ? scriptedBlogPost(message) : null;
  const lower = message.toLowerCase();
  const hex = message.match(/#[0-9A-Fa-f]{6}/);
  if (hex && /(color|colour|brand)/i.test(message)) {
    return {
      summary: `Set brand colour to ${hex[0]}`,
      siteConfig: { brandColor: hex[0] },
    };
  }
  if (/about/i.test(lower)) {
    const m = message.match(/about[:\s]+(.+)/i);
    if (m) return { summary: 'Update about page', siteConfig: { about: m[1].trim() } };
  }
  if (/layout\s+(modern|classic|minimal|bold)/i.test(message)) {
    const layout = message.match(/layout\s+(modern|classic|minimal|bold)/i)?.[1] as OwnerChangeSet['siteConfig'] extends infer S
      ? S extends { layout?: infer L }
        ? L
        : never
      : never;
    return { summary: `Switch layout to ${layout}`, siteConfig: { layout } };
  }
  const productMatch = message.match(/add product[:\s]+([^,]+),?\s*(.+?),\s*R?(\d+(?:\.\d{2})?)/i);
  if (productMatch) {
    return {
      summary: `Add product ${productMatch[1].trim()}`,
      products: [
        {
          action: 'create',
          name: productMatch[1].trim(),
          description: productMatch[2].trim(),
          price: productMatch[3],
          // The typed shorthand has no photo; the owner chose it, so the placeholder is deliberate.
          useDefaultImage: true,
        },
      ],
    };
  }
  return scriptedBlogPost(message);
}

function scriptedBlogPost(message: string): OwnerChangeSet | null {
  const postMatch = message.match(/add (?:blog )?post[:\s]+([^:]+):\s*(.+)/i);
  if (!postMatch) return null;
  return {
    summary: `Add blog post ${postMatch[1].trim()}`,
    articles: [
      {
        action: 'create',
        title: postMatch[1].trim(),
        content: `<p>${postMatch[2].trim()}</p>`,
        excerpt: postMatch[2].trim().slice(0, 200),
        status: 'published',
      },
    ],
  };
}

export async function proposeOwnerChanges(params: {
  message: string;
  language: string;
  config: SiteConfig;
  history: { role: 'user' | 'assistant'; content: string }[];
  /** The editor section the owner is in. Sections with their own AI profile get their own prompt and wording. */
  editorTab?: OwnerEditorTabId;
  /** The owner's current products, so the model can update or remove them by id. */
  products?: { id: string; name: string; slug?: string }[];
  onBeforeGemini?: () => Promise<AiEditReservation>;
  onGeminiFailed?: (reservation: AiEditReservation, aiErr: unknown) => Promise<void>;
}): Promise<{
  reply: string;
  changeSet: OwnerChangeSet | null;
  /** True when the app turned an incomplete change into a question for the owner (no change set). */
  needsInfo: boolean;
  /** Server-log note when needsInfo is true. */
  needsInfoDetail?: string;
  hint: string;
  quickReplies: { label: string; description?: string; message: string }[];
  metered: boolean;
}> {
  const tab = params.editorTab;
  const customTab = ownerTabHasCustomAi(tab) ? tab : null;
  const OWNER_OPTIONS_HINT = ownerEditorAiProfile(tab ?? 'brand').optionsHint;
  const quickReplies = OWNER_QUICK_ACTIONS.map((a) => ({
    label: a.label,
    description: a.description,
    message: a.message,
  }));

  const scripted = scriptedOwnerChange(params.message, customTab);
  if (scripted) {
    return {
      reply: `Proposed: ${scripted.summary}. Review below and click Apply or Cancel.\n\n${OWNER_OPTIONS_HINT}`,
      changeSet: ownerChangeSetSchema.parse(scripted),
      needsInfo: false,
      hint: OWNER_OPTIONS_HINT,
      quickReplies,
      metered: false,
    };
  }

  if (!aiConfigured()) {
    const list = customTab
      ? ownerTabNoAiList(customTab)
      : OWNER_QUICK_ACTIONS.map((a) => `• ${a.label}: ${a.description}`).join('\n');
    return {
      reply: `${OWNER_NO_AI_HINT}\n\n${OWNER_OPTIONS_HINT}\n${list}`,
      changeSet: null,
      needsInfo: false,
      hint: OWNER_OPTIONS_HINT,
      quickReplies,
      metered: false,
    };
  }

  const actionList = OWNER_QUICK_ACTIONS.map((a) => `• ${a.label} — ${a.description}`).join('\n');
  const productLines = (params.products ?? []).map((p) => `- ${p.id} — ${p.name}`).join('\n');
  const system = customTab ? customTabSystem(customTab, params) : `You are a site editor for a small business storefront. The owner writes in ${params.language}; reply in that language. All stored site fields MUST be English (translate). Available actions:
${actionList}

Return one JSON object and nothing else: {"reply": string, "changeSet": null | object}
- "reply" is always required: plain text for the owner. When the owner asks what you can do, list the options above. Do not add a closing "use a quick action" sentence; the app adds it.
- "changeSet" is null when you only answer or ask a question. Otherwise it MUST match this JSON Schema exactly (the "summary" field is always required):
${ownerChangeSetJsonSchemaText()}
Asking the owner (the app turns anything you leave out into a question too, but ask well yourself):
- Collect everything a change needs BEFORE proposing it. If anything required is missing, set "changeSet" to null and put ONE question in "reply" that lists EVERY missing item at once, in the owner's language. Never ask one item at a time, and never invent a value.
- Use the whole conversation: values the owner already gave in earlier messages count; ask only for what is still missing.
- A request is ambiguous when it could mean different things (for example "sell golf balls" while products already exist: add alongside them, or replace them?). Ask that in the same question.
Product rules:
- A new product (action "create") needs: name, description, price and a photo. Price is a string such as "99" and MUST be a price the owner gave. The photo is imageUrl (an https link the owner gave) or useDefaultImage true ONLY if the owner said to use a placeholder for now. The shop category is assigned by the app; do not ask for it. Stock and SKU are optional: do not ask.
- To change an existing product use action "update" with its id from the list below and only the fields that change.
- To delete an existing product use action "remove" with its id from the list below. Only use ids from the list.
- No other action values exist.
Blog posts (action "create") need a title and the text of the post; do not invent either.
Store settings (payments, shipping, booking, newsletter) and SEO are not part of a change set: tell the owner to use the controls in that section.
Existing products (id — name):
${productLines || '(none)'}
Current site-config: ${JSON.stringify(params.config)}`;

  let reservation: AiEditReservation | undefined;
  if (params.onBeforeGemini) {
    reservation = await params.onBeforeGemini();
  }
  let parsed: OwnerAssistantParsed;
  try {
    const result = await chatCompletion({
      system,
      messages: [
        ...params.history.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: params.message },
      ],
      jsonMode: true,
    });
    parsed = parseOwnerAssistantOutput(result.content, {
      language: params.language,
      catalog: params.products,
      askKeepOrReplaceIfCreating:
        (params.products?.length ?? 0) > 0 &&
        !params.history.some(
          (m) => m.role === 'assistant' && m.content.includes(ownerKeepOrReplaceSentence(params.language))
        ),
    });
    if (customTab === 'payments' && parsed.kind !== 'needs_info' && parsed.changeSet) {
      throw new Error('The payments assistant returned a settings change, which this section does not apply. Change settings with the controls above.');
    }
  } catch (err) {
    // A call whose answer cannot be used is refunded the same way as a failed call.
    if (reservation && params.onGeminiFailed) {
      await params.onGeminiFailed(reservation, err);
    }
    throw err;
  }

  if (parsed.kind === 'needs_info') {
    return {
      reply: parsed.reply,
      changeSet: null,
      needsInfo: true,
      needsInfoDetail: parsed.detail,
      hint: OWNER_OPTIONS_HINT,
      quickReplies,
      metered: true,
    };
  }
  return {
    reply: parsed.reply.includes(OWNER_OPTIONS_HINT) ? parsed.reply : `${parsed.reply}\n\n${OWNER_OPTIONS_HINT}`,
    changeSet: parsed.changeSet,
    needsInfo: false,
    hint: OWNER_OPTIONS_HINT,
    quickReplies,
    metered: true,
  };
}

function customTabSystem(
  tab: Parameters<typeof ownerTabPrompt>[0],
  params: { language: string; config: SiteConfig }
): string {
  if (tab === 'payments') {
    return `${ownerTabPrompt(tab, params.config)}
The owner writes in ${params.language}; reply in that language.

Return one JSON object and nothing else: {"reply": string, "changeSet": null}. "changeSet" is always null in this section.`;
  }
  return `${ownerTabPrompt(tab, params.config)}
The owner writes in ${params.language}; reply in that language. Text you write for the site (post titles, drafts, excerpts, tags) is stored in the site's own language: write it in ${params.language} too, unless the owner asks otherwise.

Return one JSON object and nothing else: {"reply": string, "changeSet": null | object}
- "reply" is always required: plain text for the owner. Do not add a closing "use a button" sentence; the app adds it.
- "changeSet" is null when you only answer, suggest or ask. Otherwise it MUST match this JSON Schema exactly (the "summary" field is always required):
${ownerChangeSetJsonSchemaText()}
- Collect what a change needs BEFORE proposing it. If something required is missing, set "changeSet" to null and ask ONE question listing every missing item. Never invent a value.`;
}

import { z } from 'zod';
import { ownerChangeSetSchema, type OwnerChangeSet } from './owner-change-schema';
import { ownerMissingQuestion } from '@/lib/i18n/owner-assistant-copy';
import { collectOwnerMissingItems, issueIsMissingField } from './owner-assistant-missing';

/** What the model must return: a reply for the owner and either no change or a full change set. */
export const ownerAssistantOutputSchema = z.object({
  reply: z.string().min(1),
  changeSet: ownerChangeSetSchema.nullable().optional(),
});

/**
 * The model answered, but not in the shape the assistant needs. `message` is a plain sentence for the
 * owner; `detail` is the technical reason (schema paths, truncated model output) for logs and
 * SHOW_DEBUG_ERRORS only.
 */
export class OwnerAssistantOutputError extends Error {
  readonly detail: string;
  constructor(message: string, detail: string) {
    super(message);
    this.name = 'OwnerAssistantOutputError';
    this.detail = detail;
  }
}

/** The change-set JSON Schema given to the model, generated from the same zod schema that validates the answer. */
export function ownerChangeSetJsonSchemaText(): string {
  return JSON.stringify(z.toJSONSchema(ownerChangeSetSchema, { io: 'input' }));
}

function issuePathText(path: PropertyKey[]): string {
  return path.reduce<string>(
    (acc, seg) => (typeof seg === 'number' ? `${acc}[${seg}]` : acc ? `${acc}.${String(seg)}` : String(seg)),
    ''
  );
}

function ordinalProduct(index: number): string {
  return `product ${index + 1}`;
}

/** Short plain-language reasons, one per distinct problem, in the order they were found. */
export function describeOwnerAssistantIssues(issues: readonly z.core.$ZodIssue[]): string[] {
  const reasons: string[] = [];
  const add = (text: string) => {
    if (!reasons.includes(text)) reasons.push(text);
  };
  for (const issue of issues) {
    const path = issue.path;
    if (path[0] === 'reply' || (path.length === 0 && issue.code === 'invalid_type')) {
      add('it sent no reply text');
    } else if (path.includes('summary')) {
      add('it left out the summary of the change');
    } else if (path.includes('products') && typeof path[path.indexOf('products') + 1] === 'number') {
      const idx = path[path.indexOf('products') + 1] as number;
      const field = path[path.indexOf('products') + 2];
      if (field === 'price') add(`it gave no price for ${ordinalProduct(idx)}`);
      else if (field === 'action' || field === undefined) {
        add(`it asked for an action on ${ordinalProduct(idx)} that the editor does not support (only add, change or remove)`);
      } else if (field === 'id') add(`it did not say which existing product ${ordinalProduct(idx)} is`);
      else add(`${ordinalProduct(idx)} is missing or has an invalid ${String(field)}`);
    } else {
      add(`${issuePathText(path) || 'a field'} was missing or invalid`);
    }
  }
  return reasons;
}

function technicalDetail(issues: readonly z.core.$ZodIssue[], rawModelOutput: string): string {
  const list = issues
    .map((i) => `${issuePathText(i.path) || '(root)'}: ${i.message}`)
    .join('; ');
  const raw = rawModelOutput.replace(/\s+/g, ' ').slice(0, 600);
  return `Model output failed validation — ${list} — output: ${raw}`;
}

export type OwnerAssistantParsed =
  | { kind: 'proposal'; reply: string; changeSet: OwnerChangeSet | null }
  | {
      kind: 'needs_info';
      /** The app-built question (owner's language). The model's own reply and change set are dropped. */
      reply: string;
      changeSet: null;
      /** Technical note for the server log: what was missing, from which model output. */
      detail: string;
    };

export type OwnerAssistantParseContext = {
  /** Owner language; the question is built by the app, not the model. */
  language?: string;
  /** Existing products, used to name the product an update refers to. */
  catalog?: { id: string; name: string }[];
  /** The owner already has products and has not yet been asked whether to keep or replace them. */
  askKeepOrReplaceIfCreating?: boolean;
};

/**
 * Parses the model's JSON answer once, with no repair, retry or default reply.
 * - valid: a proposal (or a plain reply with no change set);
 * - a create/update/post that only lacks required values: the app turns that into ONE localized question
 *   listing every missing item (no change set, no second model call);
 * - anything else that does not match (unknown action, wrong type, bad id, broken JSON): an error with a plain
 *   sentence for the owner and the technical detail kept separately.
 */
export function parseOwnerAssistantOutput(
  content: string,
  ctx: OwnerAssistantParseContext = {}
): OwnerAssistantParsed {
  let json: unknown;
  try {
    json = JSON.parse(content);
  } catch (err) {
    throw new OwnerAssistantOutputError(
      "The assistant's answer was not valid JSON, so nothing was changed. Please try again.",
      `Model output was not JSON (${err instanceof Error ? err.message : String(err)}) — output: ${content.replace(/\s+/g, ' ').slice(0, 600)}`
    );
  }
  const parsed = ownerAssistantOutputSchema.safeParse(json);
  if (parsed.success) {
    return { kind: 'proposal', reply: parsed.data.reply, changeSet: parsed.data.changeSet ?? null };
  }

  const rawChangeSet =
    json && typeof json === 'object' ? (json as { changeSet?: unknown }).changeSet : undefined;
  const missing = collectOwnerMissingItems(rawChangeSet, ctx.catalog);
  const onlyMissing =
    missing.length > 0 &&
    parsed.error.issues.every(
      (issue) =>
        (issue.path.length === 1 && issue.path[0] === 'reply') ||
        issueIsMissingField(issue, json, true)
    );
  if (onlyMissing) {
    const rawProducts = (rawChangeSet as { products?: { action?: unknown }[] }).products ?? [];
    const creating = missing.some((m) => m.kind === 'productCreate');
    const removing = rawProducts.some((p) => p?.action === 'remove');
    return {
      kind: 'needs_info',
      reply: ownerMissingQuestion(ctx.language, missing, {
        askKeepOrReplace: Boolean(ctx.askKeepOrReplaceIfCreating) && creating && !removing,
      }),
      changeSet: null,
      detail: `Change set incomplete, turned into a question (missing: ${missing
        .map((m) => `${m.kind}${m.label ? ` "${m.label}"` : ''}: ${m.fields.join(', ')}`)
        .join('; ')}) — ${technicalDetail(parsed.error.issues, content)}`,
    };
  }

  const reasons = describeOwnerAssistantIssues(parsed.error.issues);
  const because = reasons.length ? ` Problems: ${reasons.join('; ')}.` : '';
  throw new OwnerAssistantOutputError(
    `The assistant's proposed changes were incomplete, so nothing was changed.${because} Please try again.`,
    technicalDetail(parsed.error.issues, content)
  );
}

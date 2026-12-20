/**
 * What an owner request still lacks before the assistant may propose it. Built from the raw model JSON
 * (not from zod text) so the question can list every missing item at once and be localized.
 *
 * Required fields come from what the Products tab and the backend create call need:
 *  - new product: name, price, description, and a photo link (or the owner's explicit "placeholder for now");
 *    the shop category is assigned by the app, stock and SKU are optional
 *  - change a product: which product, and at least one of name / description / price
 *  - remove a product: which product
 *  - new blog post: title and text (status defaults to published, excerpt is optional)
 */
export type OwnerMissingField =
  | 'productName'
  | 'productDescription'
  | 'productPrice'
  | 'productImage'
  | 'productWhich'
  | 'productChanges'
  | 'articleTitle'
  | 'articleContent';

export type OwnerMissingItem = {
  kind: 'productCreate' | 'productUpdate' | 'productRemove' | 'articleCreate';
  /** The name or title the owner already gave, if any. */
  label?: string;
  fields: OwnerMissingField[];
};

function blank(v: unknown): boolean {
  return v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
}

function label(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

/** Missing required fields per item of a raw (unvalidated) change set, in field order. Items with an unknown action are skipped. */
export function collectOwnerMissingItems(
  rawChangeSet: unknown,
  catalog: { id: string; name: string }[] = []
): OwnerMissingItem[] {
  if (!rawChangeSet || typeof rawChangeSet !== 'object') return [];
  const cs = rawChangeSet as { products?: unknown; articles?: unknown };
  const items: OwnerMissingItem[] = [];

  for (const raw of Array.isArray(cs.products) ? cs.products : []) {
    if (!raw || typeof raw !== 'object') continue;
    const p = raw as Record<string, unknown>;
    const fields: OwnerMissingField[] = [];
    if (p.action === 'create') {
      if (blank(p.name)) fields.push('productName');
      if (blank(p.price)) fields.push('productPrice');
      if (blank(p.description)) fields.push('productDescription');
      if (blank(p.imageUrl) && p.useDefaultImage !== true) fields.push('productImage');
      if (fields.length) items.push({ kind: 'productCreate', label: label(p.name), fields });
    } else if (p.action === 'update') {
      if (blank(p.id)) fields.push('productWhich');
      if (blank(p.name) && blank(p.description) && blank(p.price)) fields.push('productChanges');
      if (fields.length) {
        const known = catalog.find((c) => c.id === p.id)?.name;
        items.push({ kind: 'productUpdate', label: known ?? label(p.name), fields });
      }
    } else if (p.action === 'remove') {
      if (blank(p.id)) items.push({ kind: 'productRemove', fields: ['productWhich'] });
    }
  }

  for (const raw of Array.isArray(cs.articles) ? cs.articles : []) {
    if (!raw || typeof raw !== 'object') continue;
    const a = raw as Record<string, unknown>;
    if (a.action !== 'create') continue;
    const fields: OwnerMissingField[] = [];
    if (blank(a.title)) fields.push('articleTitle');
    if (blank(a.content)) fields.push('articleContent');
    if (fields.length) items.push({ kind: 'articleCreate', label: label(a.title), fields });
  }
  return items;
}

function rawAt(root: unknown, path: PropertyKey[]): unknown {
  let cur: unknown = root;
  for (const seg of path) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<PropertyKey, unknown>)[seg];
  }
  return cur;
}

/**
 * True when a zod issue (path starts at the model envelope: changeSet.products[i].price …) is nothing more than
 * one of the missing fields found by collectOwnerMissingItems, or the model's own summary, which is moot when
 * no change is proposed. A value that is present but wrong (price 99 as a number, id "abc") is malformed output.
 */
export function issueIsMissingField(
  issue: { path: PropertyKey[]; code: string },
  envelope: unknown,
  hasMissing: boolean
): boolean {
  if (!hasMissing) return false;
  const path = issue.path;
  if (path[0] !== 'changeSet') return false;
  if (path.length === 2 && path[1] === 'summary') return blank(rawAt(envelope, path));
  if (path.length !== 4 || typeof path[2] !== 'number' || typeof path[3] !== 'string') return false;
  const [, group, , key] = path as [string, string, number, string];
  if (group === 'products') {
    if (key === 'imageUrl' && issue.code === 'custom') return true;
    if (key === 'changes' && issue.code === 'custom') return true;
    return ['name', 'description', 'price', 'id'].includes(key) && blank(rawAt(envelope, path));
  }
  if (group === 'articles') {
    return ['title', 'content'].includes(key) && blank(rawAt(envelope, path));
  }
  return false;
}

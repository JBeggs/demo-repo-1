export type OwnerEditorTabId =
  | 'brand'
  | 'pages'
  | 'products'
  | 'blog'
  | 'payments'
  | 'seo'
  | 'extras';

export const OWNER_EDITOR_TABS: Array<{ id: OwnerEditorTabId; label: string }> = [
  { id: 'brand', label: 'Brand' },
  { id: 'pages', label: 'Pages and heroes' },
  { id: 'products', label: 'Products' },
  { id: 'blog', label: 'Blog' },
  { id: 'payments', label: 'Payments and shipping' },
  { id: 'seo', label: 'SEO' },
  { id: 'extras', label: 'Extras' },
];

export type OwnerEditorQuickAction = {
  label: string;
  message: string;
};

export const OWNER_EDITOR_QUICK_BY_TAB: Record<OwnerEditorTabId, OwnerEditorQuickAction[]> = {
  brand: [
    { label: 'Indigo brand colour', message: 'Set brand colour to #4F46E5' },
    { label: 'Modern layout', message: 'Switch layout to modern' },
    { label: 'Minimal layout', message: 'Switch layout to minimal' },
  ],
  pages: [],
  products: [{ label: 'Add sample product', message: 'Add product: Sample item, Great starter product, 99' }],
  // Sections with their own AI profile take their buttons from owner-editor-ai-profile.ts.
  blog: [],
  payments: [],
  seo: [
    {
      label: 'Homepage meta (AI deploy)',
      message: 'Set SEO site title and meta description for the homepage',
    },
  ],
  extras: [
    { label: 'Cal.com booking', message: 'Set Cal.com booking embed URL on the contact page' },
    { label: 'Newsletter signup', message: 'Enable newsletter signup with the 3pillars backend' },
  ],
};

export function ownerEditorTabContext(tab: OwnerEditorTabId): string {
  const row = OWNER_EDITOR_TABS.find((t) => t.id === tab);
  return row ? `Owner is working in the "${row.label}" section of the site editor.` : '';
}
/** The editor section id for a request value, or undefined when it is not one of the sections. */
export function parseOwnerEditorTab(value: string): OwnerEditorTabId | undefined {
  return OWNER_EDITOR_TABS.find((tab) => tab.id === value)?.id;
}

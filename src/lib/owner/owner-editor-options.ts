export const OWNER_OPTIONS_HINT =
  'Use a quick action above or describe what you want to change in this section.';

export type OwnerQuickAction = {
  id: string;
  label: string;
  description: string;
  message: string;
};

export const OWNER_QUICK_ACTIONS: OwnerQuickAction[] = [
  {
    id: 'colour-indigo',
    label: 'Brand colour',
    description: 'Indigo #4F46E5',
    message: 'Set brand colour to #4F46E5',
  },
  {
    id: 'colour-green',
    label: 'Brand colour',
    description: 'Green #059669',
    message: 'Set brand colour to #059669',
  },
  {
    id: 'layout-modern',
    label: 'Layout',
    description: 'Switch to modern layout',
    message: 'Switch layout to modern',
  },
  {
    id: 'layout-minimal',
    label: 'Layout',
    description: 'Switch to minimal layout',
    message: 'Switch layout to minimal',
  },
  {
    id: 'about',
    label: 'About page',
    description: 'Update your story',
    message: 'Update about: We are a friendly neighbourhood business serving our community.',
  },
  {
    id: 'hero',
    label: 'Homepage hero',
    description: 'Refresh welcome line',
    message: 'Set hero subtitle to: Fresh quality you can trust.',
  },
  {
    id: 'product',
    label: 'Add product',
    description: 'Name, description, price',
    message: 'Add product: Sample item, Great starter product, 99',
  },
  {
    id: 'blog',
    label: 'Blog post',
    description: 'Publish news',
    message: 'Add blog post: Welcome: Thanks for visiting our new site!',
  },
  {
    id: 'payments-yoco',
    label: 'Payments',
    description: 'Enable Yoco checkout',
    message: 'Enable Yoco and cash payments for checkout',
  },
  {
    id: 'shipping-flat',
    label: 'Shipping',
    description: 'Flat rate R89',
    message: 'Set flat-rate shipping to R89 and allow collection',
  },
  {
    id: 'seo-title',
    label: 'SEO',
    description: 'Homepage meta',
    message: 'Set SEO site title and meta description for the homepage',
  },
  {
    id: 'calcom',
    label: 'Booking',
    description: 'Cal.com link',
    message: 'Set Cal.com booking embed URL on the contact page',
  },
  {
    id: 'newsletter-backend',
    label: 'Newsletter',
    description: 'Footer signup',
    message: 'Enable newsletter signup with the 3pillars backend',
  },
];

export const OWNER_NO_AI_HINT =
  'No AI key? These buttons still work with the built-in command parser.';
import { z } from 'zod';
import { storeLayoutSchema } from '@/lib/site-config-schema';

const productId = z.string().uuid();

/**
 * One product change. Prices are never invented: a new product must carry the price the owner gave.
 * An update names the product by id and sends only the fields that change; removal needs only the id.
 */
export const ownerProductChangeSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('create'),
      name: z.string().trim().min(1),
      description: z.string().trim().min(1),
      price: z.string().trim().min(1),
      /** Photo link. A product needs this, or `useDefaultImage` when the owner chose a placeholder for now. */
      imageUrl: z.string().url().optional(),
      /** Only when the owner said to use a placeholder image for now. */
      useDefaultImage: z.literal(true).optional(),
    })
    .refine((p) => p.imageUrl !== undefined || p.useDefaultImage === true, {
      message: 'a new product needs imageUrl or useDefaultImage',
      path: ['imageUrl'],
    }),
  z
    .object({
      action: z.literal('update'),
      id: productId,
      name: z.string().trim().min(1).optional(),
      description: z.string().trim().min(1).optional(),
      price: z.string().trim().min(1).optional(),
    })
    .refine((p) => p.name !== undefined || p.description !== undefined || p.price !== undefined, {
      message: 'update needs at least one of name, description, price',
      path: ['changes'],
    }),
  z.object({
    action: z.literal('remove'),
    id: productId,
  }),
]);

/** Pages that have a hero (banner heading and subline) in the editor. */
export const OWNER_HERO_PAGE_IDS = ['home', 'shop', 'about', 'contact', 'faq', 'shipping', 'returns', 'privacy', 'terms', 'blog'] as const;

const ownerPageHeroSchema = z
  .object({
    heading: z.string().trim().min(1).max(120).optional(),
    subline: z.string().trim().min(1).max(300).optional(),
    /** Only the home hero has a button. */
    buttonLabel: z.string().trim().min(1).max(40).optional(),
    /** A path on the site or an https link the owner gave. */
    buttonHref: z.string().trim().regex(/^(\/[^\s]*|https:\/\/[^\s]+)$/).optional(),
    /** An https image link the owner gave. */
    imageUrl: z.string().trim().url().startsWith('https://').optional(),
  })
  .refine((h) => Object.values(h).some((v) => v !== undefined), { message: 'A hero change needs at least one field' });

export const ownerChangeSetSchema = z.object({
  summary: z.string().max(500),
  siteConfig: z
    .object({
      tagline: z.string().max(300).optional(),
      about: z.string().max(10000).optional(),
      brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      layout: storeLayoutSchema.optional(),
      heroTitle: z.string().max(200).optional(),
      heroSubtitle: z.string().max(500).optional(),
      /** New logo image (data URL or https) — regenerates favicons on apply. */
      logoDataUrl: z.string().max(12_000_000).optional(),
    })
    .optional(),
  company: z
    .object({
      name: z.string().max(200).optional(),
      description: z.string().max(5000).optional(),
      phone: z.string().max(40).optional(),
      email: z.string().email().optional(),
    })
    .optional(),
  /** Page hero text (heading, subline, button). Saved straight to the site's settings: no deploy. */
  pageHeroes: z.partialRecord(z.enum(OWNER_HERO_PAGE_IDS), ownerPageHeroSchema).optional(),
  products: z.array(ownerProductChangeSchema).optional(),
  articles: z
    .array(
      z.object({
        action: z.enum(['create']),
        title: z.string().trim().min(1),
        excerpt: z.string().max(500).optional(),
        content: z.string().trim().min(1),
        /** Short topic words shown with the post. */
        tags: z.array(z.string().trim().min(1).max(40)).max(8).optional(),
        /** Cover image: an https link the owner gave. */
        heroImageUrl: z.string().trim().url().startsWith('https://').optional(),
        status: z.enum(['draft', 'published']).default('published'),
      })
    )
    .optional(),
});

export type OwnerChangeSet = z.infer<typeof ownerChangeSetSchema>;
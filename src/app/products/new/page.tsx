import { redirect } from 'next/navigation';
import { PRODUCTS_QUICK_ADD_HREF } from '@/lib/products/products-page-tab';

/** Legacy route — Quick add lives on /products?tab=quick */
export default function StorefrontProductsNewRedirectPage() {
  redirect(PRODUCTS_QUICK_ADD_HREF);
}
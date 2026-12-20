import { redirect } from 'next/navigation';

/** Cart drawer is global; this route keeps /cart from 404ing. */
export default function CartPage() {
  redirect('/checkout');
}
import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';

describe('storefront public API (mock backend)', () => {
  beforeEach(async () => {
    process.env.MOCK_API = 'true';
    const { mockBackend } = await import('./mock-backend');
    mockBackend.resetForTests();
    const cat = await mockBackend.createCategory('Shop');
    await mockBackend.createProduct({
      name: 'Loaf',
      description: 'Bread',
      price: '25.00',
      image: '',
      category: cat.id,
    });
  });

  it('creates guest session and adds item to cart', async () => {
    const { mockBackend } = await import('./mock-backend');
    const {
      createGuestCartSession,
      getStorefrontCart,
      addStorefrontCartItem,
    } = await import('./storefront-public-api');
    const products = await mockBackend.publicProducts('demo-bakery');
    assert.ok(products.length > 0);
    const token = await createGuestCartSession();
    assert.ok(token.startsWith('mock-guest-'));
    await addStorefrontCartItem(products[0].id, 2, { guestCartToken: token });
    const cart = await getStorefrontCart({ guestCartToken: token });
    assert.equal(cart.lines.length, 1);
    assert.equal(cart.lines[0].quantity, 2);
  });

  it('fetchPublicProducts falls back to builtin demo catalog for unknown mock slug', async () => {
    process.env.MOCK_API = 'true';
    const { fetchPublicProducts } = await import('./public-api');
    const products = await fetchPublicProducts('golden-karoo-honey');
    assert.equal(products.length, 2);
    assert.equal(products[0].slug, 'sourdough-loaf');
    assert.equal(products[1].slug, 'butter-croissant');
  });

  it('checks out guest cart via create-from-cart', async () => {
    const { mockBackend } = await import('./mock-backend');
    const {
      createGuestCartSession,
      getStorefrontCart,
      addStorefrontCartItem,
      createOrderFromCart,
    } = await import('./storefront-public-api');
    const products = await mockBackend.publicProducts('demo-bakery');
    const token = await createGuestCartSession();
    await addStorefrontCartItem(products[0].id, 1, { guestCartToken: token });
    const order = await createOrderFromCart(
      {
        customer: {
          firstName: 'G',
          lastName: 'Uest',
          email: 'guest@test.com',
          phone: '+27123456789',
        },
        shipping_address: {
          street: '1 Main',
          city: 'Cape Town',
          postalCode: '8001',
          country: 'ZA',
        },
        delivery_method: 'collect',
        payment_method: 'cash',
      },
      { guestCartToken: token }
    );
    assert.ok(order.order_number);
    const cart = await getStorefrontCart({ guestCartToken: token });
    assert.equal(cart.lines.length, 0);
  });
});
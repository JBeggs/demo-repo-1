import { NextResponse } from 'next/server';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';

const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';

/**
 * Canned owner-assistant model answers (no real AI call). Chosen by the owner's last message:
 * - ends with "hockey sticks": an incomplete product (name only), answered by an app-built question;
 * - "hockey sticks: R150 …": the complete answer to that question;
 * - ends with "golf balls": the exact invalid output reported from the Brand tab (no summary, a "delete"
 *   action the editor does not have, no prices);
 * - mentions "golf balls at R": a valid change set (remove two products, add one with the owner's price);
 * - "what you can do": a capabilities reply that already ends with the options hint, as the model was told to.
 */
function ownerAssistantCannedAnswer(lastUser: string, system: string): string | null {
  const text = lastUser.trim();
  // Which section's prompt did the editor send? Lets a test prove the Blog section does not get the product prompt.
  if (/prompt check/i.test(text)) {
    return JSON.stringify({
      reply: `Prompt check: blogSection=${/Blog section/.test(system)} productRules=${/Product rules/.test(system)} seoSection=${/SEO section/.test(system)} pagesSection=${/Pages and heroes section/.test(system)} paymentsSection=${/Payments and shipping section/.test(system)}`,
      changeSet: null,
    });
  }
  if (/seo audit check/i.test(text)) {
    // Echo the audit the app put in the prompt, so a test can see it came from the saved settings.
    const audit = system.split('SEO audit')[1] ?? '';
    return JSON.stringify({
      reply: `SEO audit: ${audit.slice(0, 700)}`,
      changeSet: null,
    });
  }
  if (/hero audit check/i.test(text)) {
    const heroes = system.split('Current heroes')[1] ?? '';
    return JSON.stringify({ reply: `Heroes: ${heroes.slice(0, 500)}`, changeSet: null });
  }
  if (/hero heading and subline for my home/i.test(text)) {
    return JSON.stringify({
      reply: 'Here is a warmer home hero.',
      changeSet: {
        summary: 'Update the home hero',
        pageHeroes: { home: { heading: 'Fresh bread, baked at dawn', subline: 'Warm loaves and pastries from our oven to your table.', buttonLabel: 'Shop bread' } },
      },
    });
  }
  if (/rewrite my about story/i.test(text)) {
    return JSON.stringify({
      reply: 'Here is a warmer About story. The facts are the same.',
      changeSet: { summary: 'Rewrite the About story', siteConfig: { about: 'We bake bread every morning before sunrise.\n\nEverything is made in small batches, by hand.' } },
    });
  }
  if (/payments audit check/i.test(text)) {
    return JSON.stringify({ reply: 'Settings seen: ' + (system.split('Current settings')[1] ?? '').split('Rules:')[0].replace(/\s+/g, ' ').trim(), changeSet: null });
  }
  if (/api key|sk_live|secret key/i.test(text)) {
    return JSON.stringify({ reply: 'Please do not share keys here; they are added where the provider is connected.', changeSet: null });
  }
  if (/collection|collect/i.test(text)) {
    return JSON.stringify({ reply: 'Collecting your order: pick it up from our shop during opening hours.', changeSet: null });
  }
  if (/outline/i.test(text)) {
    return JSON.stringify({ reply: 'Home page outline:\n1. Welcome: who we are\n2. Our bread: what we bake', changeSet: null });
  }
  if (/hero image/i.test(text)) {
    return JSON.stringify({ reply: 'A wide photo of loaves on a wooden counter in soft morning light, with calm space on the left.', changeSet: null });
  }
  if (/check my seo/i.test(text)) {
    return JSON.stringify({ reply: 'Your Home title is missing. Suggested: Sunrise Bakery | Fresh bread (28)', changeSet: null });
  }
  if (/blog post about spring honey/i.test(text)) {
    return JSON.stringify({
      reply: 'Here is a draft about spring honey.',
      changeSet: {
        summary: 'Add blog post: Spring honey is here',
        articles: [
          {
            action: 'create',
            title: 'Spring honey is here',
            excerpt: 'Our first honey of the season is ready.',
            content: '<h2>The first jars</h2><p>The bees have been busy and the first jars are ready.</p>',
            tags: ['honey', 'spring'],
            status: 'draft',
          },
        ],
      },
    });
  }
  if (/title ideas/i.test(text)) {
    return JSON.stringify({ reply: '1. Spring honey is here\n2. What the bees did this winter', changeSet: null });
  }
  // Incomplete answer: a create with only a name. The app (not the model) must turn it into one question.
  if (/hockey sticks$/i.test(text)) {
    return JSON.stringify({
      reply: 'Done, I will add hockey sticks.',
      changeSet: { summary: 'Add hockey sticks', products: [{ action: 'create', name: 'Hockey sticks' }] },
    });
  }
  // The owner's one-message answer to that question: everything needed.
  if (/hockey sticks: R150/i.test(text)) {
    return JSON.stringify({
      reply: 'I will add hockey sticks at R150 with a placeholder image.',
      changeSet: {
        summary: 'Add hockey sticks',
        products: [
          {
            action: 'create',
            name: 'Hockey sticks',
            description: 'Light and strong',
            price: '150',
            useDefaultImage: true,
          },
        ],
      },
    });
  }
  if (/golf balls at R\d+/i.test(text)) {
    return JSON.stringify({
      reply: 'I will remove the two old products and add golf balls at R120.',
      changeSet: {
        summary: 'Sell golf balls',
        products: [
          { action: 'remove', id: UUID_A },
          { action: 'remove', id: UUID_B },
          {
            action: 'create',
            name: 'Golf balls',
            description: 'Box of 12 golf balls',
            price: '120',
            useDefaultImage: true,
          },
        ],
      },
    });
  }
  if (/golf balls$/i.test(text)) {
    return JSON.stringify({
      reply: 'I will switch your products to golf balls.',
      changeSet: {
        products: [
          { action: 'delete', id: UUID_A, name: 'Old product A', description: 'Old A' },
          { action: 'create', name: 'Golf balls', description: 'Box of 12 golf balls' },
          { action: 'delete', id: UUID_B, name: 'Old product B', description: 'Old B' },
        ],
      },
    });
  }
  if (/what you can do/i.test(text)) {
    return JSON.stringify({
      reply:
        'Here is what I can do:\n- Brand colours and layout\n- Products\n- Blog posts\n\nUse a quick action above or describe what you want to change in this section.',
      changeSet: null,
    });
  }
  return null;
}

/**
 * E2E-only mock OpenAI-compatible chat completions for answer review and owner SEO tests.
 * Enabled when NEXT_PUBLIC_E2E_TEST_HELPERS=true (see e2e/start-server.sh AI_BASE_URL).
 */
export async function POST(request: Request) {
  if (!e2eTestRoutesAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  let body: { messages?: { role?: string; content?: string }[] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }

  const lastUser = [...(body.messages ?? [])].reverse().find((x) => x.role === 'user')?.content ?? '';
  const system = (body.messages ?? []).find((x) => x.role === 'system')?.content ?? '';
  const ownerAssistant = ownerAssistantCannedAnswer(lastUser, system);
  if (ownerAssistant !== null) {
    return NextResponse.json({ choices: [{ message: { content: ownerAssistant } }] });
  }

  const payload = JSON.stringify(body.messages ?? []);
  const isAnswerReview = /onboarding form answers/i.test(payload);
  if (!isAnswerReview) {
    return NextResponse.json({ error: 'high demand' }, { status: 503 });
  }

  const fixes = [
    {
      field: 'whatYouSell',
      fieldLabel: 'What you sell',
      currentValue: 'widgets',
      suggestedValue: 'quality widgets',
      reason: 'Add a short qualifier for clarity.',
    },
  ];

  return NextResponse.json({
    choices: [
      {
        message: {
          content: JSON.stringify({ fixes }),
        },
      },
    ],
  });
}
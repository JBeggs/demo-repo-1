import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAcceptedAnswerFixes, applySingleAnswerFix } from './apply-answer-fix';
import { answerFixReplacements } from './answer-fix-propagate';
import { isAcceptableAnswerFix } from './onboarding-answer-review-values';
import type { OnboardingState } from './types';
import type { AnswerFixProposal } from './onboarding-answer-review-types';

test('applyAcceptedAnswerFixes updates only accepted fields', () => {
  const state: OnboardingState = {
    phase: 'answer_review',
    companyName: 'Old Name',
    email: 'a@b.com',
  };
  const proposals: AnswerFixProposal[] = [
    {
      id: '1',
      source: 'rules',
      field: 'companyName',
      fieldLabel: 'Name',
      currentValue: 'Old Name',
      suggestedValue: 'New Name',
      reason: 'Typo',
    },
    {
      id: '2',
      source: 'rules',
      field: 'contactEmail',
      fieldLabel: 'Email',
      currentValue: '',
      suggestedValue: 'shop@b.com',
      reason: 'Missing',
    },
  ];
  const next = applyAcceptedAnswerFixes(state, proposals, { '1': 'accepted', '2': 'rejected' });
  assert.equal(next.companyName, 'New Name');
  assert.equal(next.contactEmail, undefined);
});

test('applyAcceptedAnswerFixes applies pageContent object JSON and plain intro text', () => {
  const state: OnboardingState = {
    phase: 'answer_review',
    pageContent: {
      about: { title: 'About', heading: 'Old', intro: 'Old intro' },
    },
  };
  const objectFix: AnswerFixProposal = {
    id: 'pc1',
    source: 'ai',
    field: 'pageContent.about',
    fieldLabel: 'About',
    currentValue: '{}',
    suggestedValue: JSON.stringify({
      title: 'About',
      heading: 'About us',
      intro: 'We bake daily.',
    }),
    reason: 'Improve copy',
  };
  const plainFix: AnswerFixProposal = {
    id: 'pc2',
    source: 'rules',
    field: 'pageContent.contact',
    fieldLabel: 'Contact',
    currentValue: '(empty)',
    suggestedValue: 'Reach us anytime.',
    reason: 'Missing intro',
  };
  const next = applyAcceptedAnswerFixes(state, [objectFix, plainFix], {
    pc1: 'accepted',
    pc2: 'accepted',
  });
  assert.equal(next.pageContent?.about?.intro, 'We bake daily.');
  assert.equal(next.pageContent?.contact?.intro, 'Reach us anytime.');
});
test('accepting an About fix also updates aboutContent (published about.md)', () => {
  const state: OnboardingState = {
    phase: 'answer_review',
    aboutContent: 'We sell in South Afirka.',
    pageContent: { about: { title: 'About', heading: 'About Co', intro: 'We sell in South Afirka.' } },
  };
  const fix: AnswerFixProposal = {
    id: 'a1',
    source: 'ai',
    field: 'pageContent.about',
    fieldLabel: 'About',
    currentValue: '{}',
    suggestedValue: JSON.stringify({ title: 'About', heading: 'About Co', intro: 'We sell in South Africa.' }),
    reason: 'Typo',
  };
  const next = applyAcceptedAnswerFixes(state, [fix], { a1: 'accepted' });
  assert.equal(next.pageContent?.about?.intro, 'We sell in South Africa.');
  assert.equal(next.aboutContent, 'We sell in South Africa.');
});

test('a typo fixed in one field is corrected everywhere the same text was copied', () => {
  const aboutOld = { title: 'About', heading: 'About Co', intro: 'We sell honey across South Afirka.' };
  const state: OnboardingState = {
    phase: 'answer_review',
    whatYouSell: 'Honey from South Afirka',
    description: 'Farm honey across South Afirka.',
    targetCustomers: 'Families in Afirka',
    aboutContent: 'We sell honey across South Afirka.',
    pageContent: {
      about: aboutOld,
      contact: { title: 'Contact', heading: 'Contact', intro: 'Call us.' },
      shop: { title: 'Shop', heading: 'Shop', intro: 'Our best honey from South Afirka.' },
    },
    products: [
      { id: 'p1', name: 'Afirka honey', description: 'Pure Afirka honey.', price: 10, categoryName: 'Honey' },
    ] as OnboardingState['products'],
  };
  const fix: AnswerFixProposal = {
    id: 'f1',
    source: 'ai',
    field: 'pageContent.about',
    fieldLabel: 'About',
    currentValue: JSON.stringify(aboutOld),
    suggestedValue: JSON.stringify({ ...aboutOld, intro: 'We sell honey across South Africa.' }),
    reason: 'Typo',
  };
  const next = applyAcceptedAnswerFixes(state, [fix], { f1: 'accepted' });
  assert.equal(next.pageContent?.about?.intro, 'We sell honey across South Africa.');
  assert.equal(next.aboutContent, 'We sell honey across South Africa.');
  assert.equal(next.whatYouSell, 'Honey from South Africa');
  assert.equal(next.description, 'Farm honey across South Africa.');
  assert.equal(next.targetCustomers, 'Families in Africa');
  assert.equal(next.pageContent?.shop?.intro, 'Our best honey from South Africa.');
  assert.equal(next.products?.[0].name, 'Africa honey');
  assert.equal(next.products?.[0].description, 'Pure Africa honey.');
});

test('a typo fixed in a Business field reaches the shop intro and About text', () => {
  const state: OnboardingState = {
    phase: 'review',
    whatYouSell: 'Handmade soap and candels',
    aboutContent: 'We make soap and candels by hand.',
    pageContent: {
      about: { title: 'About', heading: 'About', intro: 'We make soap and candels by hand.' },
      shop: { title: 'Shop', heading: 'Shop', intro: 'Browse candels and soap.' },
    },
  };
  const fix: AnswerFixProposal = {
    id: 'f2',
    source: 'ai',
    field: 'whatYouSell',
    fieldLabel: 'What you sell',
    currentValue: 'Handmade soap and candels',
    suggestedValue: 'Handmade soap and candles',
    reason: 'Typo',
  };
  const next = applySingleAnswerFix(state, fix);
  assert.equal(next.whatYouSell, 'Handmade soap and candles');
  assert.equal(next.aboutContent, 'We make soap and candles by hand.');
  assert.equal(next.pageContent?.about?.intro, 'We make soap and candles by hand.');
  assert.equal(next.pageContent?.shop?.intro, 'Browse candles and soap.');
});

test('propagation leaves longer words that merely contain the typo alone', () => {
  const state: OnboardingState = {
    phase: 'review',
    whatYouSell: 'Cat food',
    description: 'Category: cat foods and Cat food.',
  };
  const fix: AnswerFixProposal = {
    id: 'f3',
    source: 'ai',
    field: 'whatYouSell',
    fieldLabel: 'x',
    currentValue: 'Cat food',
    suggestedValue: 'Dog food',
    reason: 'x',
  };
  const next = applySingleAnswerFix(state, fix);
  assert.equal(next.whatYouSell, 'Dog food');
  assert.equal(next.description, 'Category: cat foods and Dog food.');
});

test('a proposal with an empty suggestion is not acceptable and changes nothing', () => {
  const state: OnboardingState = { phase: 'review', companyName: 'Acme', contactEmail: 'bad' };
  const info: AnswerFixProposal = {
    id: 'i1',
    source: 'rules',
    field: 'contactEmail',
    fieldLabel: 'Email',
    currentValue: 'bad',
    suggestedValue: '',
    reason: 'Invalid',
  };
  assert.equal(isAcceptableAnswerFix(info), false);
  assert.equal(applySingleAnswerFix(state, info), state);
  assert.deepEqual(applyAcceptedAnswerFixes(state, [info], { i1: 'accepted' }), state);
  assert.equal(isAcceptableAnswerFix({ ...info, suggestedValue: 'bad' }), false);
  assert.equal(isAcceptableAnswerFix({ ...info, suggestedValue: 'ok@example.com' }), true);
});

test('isiXhosa/isiZulu noun prefixes: a proper-noun typo is fixed under every prefix', () => {
  const state: OnboardingState = {
    phase: 'review',
    chatLanguage: 'xh',
    whatYouSell: 'Ubusi baseAfirka',
    description: 'Sithengisa kwiAfirka yonke.',
    pageContent: { about: { title: 'A', heading: 'A', intro: 'Sithengisa kwiAfirka yonke.' } },
  };
  const fix: AnswerFixProposal = {
    id: 'x1',
    source: 'ai',
    field: 'description',
    fieldLabel: 'x',
    currentValue: 'Sithengisa kwiAfirka yonke.',
    suggestedValue: 'Sithengisa kwiAfrika yonke.',
    reason: 'x',
  };
  const next = applySingleAnswerFix(state, fix);
  assert.equal(next.description, 'Sithengisa kwiAfrika yonke.');
  assert.equal(next.whatYouSell, 'Ubusi baseAfrika');
  assert.equal(next.pageContent?.about?.intro, 'Sithengisa kwiAfrika yonke.');
});

test('several words rewritten in one AI edit: each misspelled token is corrected everywhere it appears', () => {
  const state: OnboardingState = {
    phase: 'review',
    chatLanguage: 'af',
    targetCustomers: 'Tuinmakers en plantliefhebers reg oor Suid-Afrka wat maklike kamerplante soek',
    uniqueSellingPoints: 'Ons plantliefhebers kom van Suid-Afrka.',
    aboutContent: 'Tuinmakers en plantliefhebers reg oor Suid-Afrka.',
    pageContent: {
      about: { title: 'Oor ons', heading: 'Oor ons', intro: 'Tuinmakers en plantliefhebers reg oor Suid-Afrka.' },
      shop: { title: 'Winkel', heading: 'Winkel', intro: 'Plante vir plantliefhebers.' },
    },
    products: [
      {
        localId: 'p1',
        name: 'Snake Plant',
        price: '1250.50',
        description: "'n Sterk plant wat in lae lig groei. Gekweek in Suid-Afrka.",
        categoryName: 'Binnenshuise plante',
      },
    ] as OnboardingState['products'],
  };
  const fix: AnswerFixProposal = {
    id: 'w1',
    source: 'ai',
    field: 'targetCustomers',
    fieldLabel: 'Ideale kliënte',
    currentValue: 'Tuinmakers en plantliefhebers reg oor Suid-Afrka wat maklike kamerplante soek',
    suggestedValue: 'Tuinmakers en plantliefhebbers regoor Suid-Afrika wat maklike kamerplante soek',
    reason: 'x',
  };
  assert.deepEqual(answerFixReplacements(fix.currentValue, fix.suggestedValue), [
    ['plantliefhebers', 'plantliefhebbers'],
    ['reg oor', 'regoor'],
    ['Afrka', 'Afrika'],
  ]);
  const next = applySingleAnswerFix(state, fix);
  assert.equal(next.targetCustomers, fix.suggestedValue);
  assert.equal(next.uniqueSellingPoints, 'Ons plantliefhebbers kom van Suid-Afrika.');
  assert.equal(next.aboutContent, 'Tuinmakers en plantliefhebbers regoor Suid-Afrika.');
  assert.equal(next.pageContent?.about?.intro, 'Tuinmakers en plantliefhebbers regoor Suid-Afrika.');
  assert.equal(next.pageContent?.shop?.intro, 'Plante vir plantliefhebbers.');
  assert.equal(next.products?.[0].description, "'n Sterk plant wat in lae lig groei. Gekweek in Suid-Afrika.");
});

test('a rewrite that is not a misspelling is not spread to other fields word by word', () => {
  const pairs = answerFixReplacements('Verkoop koffie en tee in Durban', 'Ons bedryf ’n kafee in Durban');
  assert.deepEqual(pairs, []);
});

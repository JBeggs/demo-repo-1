import type { OwnerMissingField, OwnerMissingItem } from '@/lib/server/owner-assistant-missing';
import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';

/**
 * App-written owner-assistant text (never produced by the model): the "I need X, Y, Z" question for an
 * incomplete change, and the product-SEO follow-up after a product change is saved.
 * en/af/zu/xh only, like the rest of the scripted copy; any other language code gets English, as uiString does.
 */
type Copy = {
  fields: Record<OwnerMissingField, string>;
  productCreateNamed: (name: string) => string;
  productCreate: string;
  productUpdateNamed: (name: string) => string;
  productUpdate: string;
  productRemove: string;
  articleNamed: (title: string) => string;
  article: string;
  keepOrReplace: string;
  footer: string;
  seoFollowUp: string;
  seoButton: string;
};

const EN: Copy = {
  fields: {
    productName: 'the product name',
    productPrice: 'the price (in rand)',
    productDescription: 'a short description',
    productImage:
      'a photo link (https://…), or tell me to use a placeholder image for now; you can upload a photo later under Products',
    productWhich: 'which of your existing products you mean',
    productChanges: 'what to change: the name, the description or the price',
    articleTitle: 'the title',
    articleContent: 'the text of the post',
  },
  productCreateNamed: (n) => `To add “${n}” I need:`,
  productCreate: 'To add this product I need:',
  productUpdateNamed: (n) => `To change “${n}” I need:`,
  productUpdate: 'To change a product I need:',
  productRemove: 'To remove a product I need:',
  articleNamed: (n) => `To add the blog post “${n}” I need:`,
  article: 'To add this blog post I need:',
  keepOrReplace:
    'You already have products in your shop. Should I keep them and add this alongside them, or remove the existing products?',
  footer:
    'Please answer all of these in one message and I will prepare the change. I will not guess any of them.',
  seoFollowUp:
    'Your product change is saved. You can also set the product’s SEO title and description: open Products, choose Edit on the product, then open the SEO section.',
  seoButton: 'Open Products',
};

const AF: Copy = {
  fields: {
    productName: 'die produknaam',
    productPrice: 'die prys (in rand)',
    productDescription: '’n kort beskrywing',
    productImage:
      '’n foto-skakel (https://…), of sê vir my om vir eers ’n plekhouer-prent te gebruik; jy kan later ’n foto onder Produkte oplaai',
    productWhich: 'watter een van jou bestaande produkte jy bedoel',
    productChanges: 'wat om te verander: die naam, die beskrywing of die prys',
    articleTitle: 'die titel',
    articleContent: 'die teks van die pos',
  },
  productCreateNamed: (n) => `Om “${n}” by te voeg het ek die volgende nodig:`,
  productCreate: 'Om hierdie produk by te voeg het ek die volgende nodig:',
  productUpdateNamed: (n) => `Om “${n}” te verander het ek die volgende nodig:`,
  productUpdate: 'Om ’n produk te verander het ek die volgende nodig:',
  productRemove: 'Om ’n produk te verwyder het ek die volgende nodig:',
  articleNamed: (n) => `Om die blogpos “${n}” by te voeg het ek die volgende nodig:`,
  article: 'Om hierdie blogpos by te voeg het ek die volgende nodig:',
  keepOrReplace:
    'Jy het reeds produkte in jou winkel. Moet ek hulle hou en dit daarnaas byvoeg, of die bestaande produkte verwyder?',
  footer:
    'Antwoord asseblief op almal in een boodskap, dan berei ek die wysiging voor. Ek sal niks raai nie.',
  seoFollowUp:
    'Jou produkwysiging is gestoor. Jy kan ook die produk se SEO-titel en -beskrywing stel: maak Produkte oop, kies Wysig by die produk en maak dan die SEO-afdeling oop.',
  seoButton: 'Maak Produkte oop',
};

const ZU: Copy = {
  fields: {
    productName: 'igama lomkhiqizo',
    productPrice: 'intengo (ngamarandi)',
    productDescription: 'incazelo emfushane',
    productImage:
      'isixhumanisi sesithombe (https://…), noma ungitshele ukuthi ngisebenzise isithombe esithatha indawo okwamanje; ungalayisha isithombe kamuva ngaphansi kwe-Imikhiqizo',
    productWhich: 'ngusiphi kweyakho imikhiqizo ekhona okushoyo',
    productChanges: 'okufanele kushintshwe: igama, incazelo noma intengo',
    articleTitle: 'isihloko',
    articleContent: 'umbhalo wokuthunyelwe',
  },
  productCreateNamed: (n) => `Ukuze ngengeze “${n}” ngidinga lokhu:`,
  productCreate: 'Ukuze ngengeze lo mkhiqizo ngidinga lokhu:',
  productUpdateNamed: (n) => `Ukuze ngishintshe “${n}” ngidinga lokhu:`,
  productUpdate: 'Ukuze ngishintshe umkhiqizo ngidinga lokhu:',
  productRemove: 'Ukuze ngisuse umkhiqizo ngidinga lokhu:',
  articleNamed: (n) => `Ukuze ngengeze okuthunyelwe kwebhulogi “${n}” ngidinga lokhu:`,
  article: 'Ukuze ngengeze lokhu okuthunyelwe kwebhulogi ngidinga lokhu:',
  keepOrReplace:
    'Usunemikhiqizo esitolo sakho. Ingabe ngiyigcine ngiyengeze lokhu eceleni kwayo, noma ngisuse imikhiqizo ekhona?',
  footer:
    'Ngicela uphendule konke lokhu emlayezweni owodwa, bese ngilungisa ushintsho. Angiyikuqagela lutho.',
  seoFollowUp:
    'Ushintsho lomkhiqizo wakho lulondoloziwe. Ungaphinda usethe isihloko se-SEO nencazelo yomkhiqizo: vula Imikhiqizo, khetha Hlela kumkhiqizo, bese uvula ingxenye ye-SEO.',
  seoButton: 'Vula Imikhiqizo',
};

const XH: Copy = {
  fields: {
    productName: 'igama lemveliso',
    productPrice: 'ixabiso (kwiirandi)',
    productDescription: 'inkcazo emfutshane',
    productImage:
      'ikhonkco lefoto (https://…), okanye ndixelele ukuba ndisebenzise umfanekiso othatha indawo okwangoku; unokulayisha ifoto kamva phantsi kweMiveliso',
    productWhich: 'yeyiphi kwiimveliso zakho ezikhoyo oyithethayo',
    productChanges: 'into ekufuneka itshintshwe: igama, inkcazo okanye ixabiso',
    articleTitle: 'isihloko',
    articleContent: 'isicatshulwa sepost',
  },
  productCreateNamed: (n) => `Ukongeza “${n}” ndifuna oku:`,
  productCreate: 'Ukongeza le mveliso ndifuna oku:',
  productUpdateNamed: (n) => `Ukutshintsha “${n}” ndifuna oku:`,
  productUpdate: 'Ukutshintsha imveliso ndifuna oku:',
  productRemove: 'Ukususa imveliso ndifuna oku:',
  articleNamed: (n) => `Ukongeza ipost yebhlog “${n}” ndifuna oku:`,
  article: 'Ukongeza le post yebhlog ndifuna oku:',
  keepOrReplace:
    'Sele unemiveliso evenkileni yakho. Ndiyigcine ndongeze le nto ecaleni kwayo, okanye ndisuse iimveliso ezikhoyo?',
  footer:
    'Nceda uphendule konke oku kumyalezo omnye, ndize ndilungiselele utshintsho. Andiyi kuqikelela nto.',
  seoFollowUp:
    'Utshintsho lwemveliso yakho lugcinwe. Ungasetha nesihloko se-SEO nenkcazo yemveliso: vula iMiveliso, khetha Hlela kwimveliso, uze uvule icandelo le-SEO.',
  seoButton: 'Vula iMiveliso',
};

const TABLES: Record<ScriptedChatLang, Copy> = { en: EN, af: AF, zu: ZU, xh: XH };

export function ownerAssistantCopy(language: string | undefined): Copy {
  return TABLES[asScriptedChatLang(language)];
}

function itemHeader(c: Copy, item: OwnerMissingItem): string {
  switch (item.kind) {
    case 'productCreate':
      return item.label ? c.productCreateNamed(item.label) : c.productCreate;
    case 'productUpdate':
      return item.label ? c.productUpdateNamed(item.label) : c.productUpdate;
    case 'productRemove':
      return c.productRemove;
    case 'articleCreate':
      return item.label ? c.articleNamed(item.label) : c.article;
  }
}

/**
 * One question that lists every missing item for every incomplete product or post, so the owner answers once.
 * `askKeepOrReplace` adds the add-alongside-or-replace question in the same message.
 */
export function ownerMissingQuestion(
  language: string | undefined,
  items: OwnerMissingItem[],
  options: { askKeepOrReplace?: boolean } = {}
): string {
  const c = ownerAssistantCopy(language);
  const blocks = items.map(
    (item) => [itemHeader(c, item), ...item.fields.map((f) => `• ${c.fields[f]}`)].join('\n')
  );
  if (options.askKeepOrReplace) blocks.push(c.keepOrReplace);
  blocks.push(c.footer);
  return blocks.join('\n\n');
}

export function ownerKeepOrReplaceSentence(language: string | undefined): string {
  return ownerAssistantCopy(language).keepOrReplace;
}

export function ownerProductSeoFollowUp(language: string | undefined): { text: string; button: string } {
  const c = ownerAssistantCopy(language);
  return { text: c.seoFollowUp, button: c.seoButton };
}

/** A change set that created or updated a product (not remove-only) is followed by the SEO pointer once applied. */
export function changeSetSavesProduct(changeSet: { products?: { action: string }[] } | null | undefined): boolean {
  return Boolean(changeSet?.products?.some((p) => p.action === 'create' || p.action === 'update'));
}

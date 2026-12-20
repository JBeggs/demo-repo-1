import type { FooterVariantId, HeaderVariantId } from '@/lib/site-config';
import type { ScriptedChatLang } from './scripted-chat-lang';

type VariantCopy = { label: string; description: string };

const HEADER_EN: Record<HeaderVariantId, VariantCopy> = {
  balanced: {
    label: 'Balanced bar',
    description: 'Logo and navigation share one bar, roomy on larger screens.',
  },
  centered: {
    label: 'Centered brand',
    description: 'Your name and logo centred with links underneath.',
  },
  compact: {
    label: 'Compact',
    description: 'A slim single row — more space for your page content.',
  },
  split: {
    label: 'Split nav',
    description: 'Brand on the left, menu and actions aligned on the right.',
  },
};

const HEADER_AF: Record<HeaderVariantId, VariantCopy> = {
  balanced: {
    label: 'Gebalanseerde balk',
    description: 'Logo en navigasie deel een balk, ruim op groter skerms.',
  },
  centered: {
    label: 'Handelsmerk gesentreer',
    description: 'Jou naam en logo in die middel met skakels daaronder.',
  },
  compact: {
    label: 'Kompak',
    description: "'n Dun enkel ry — meer ruimte vir jou bladinhoud.",
  },
  split: {
    label: 'Gesplete navigasie',
    description: 'Handelsmerk links, spyskaart en aksies regs.',
  },
};

const HEADER_ZU: Record<HeaderVariantId, VariantCopy> = {
  balanced: {
    label: 'Ibha elinganiselwe',
    description: 'Ilogo nezokuzulazula zabelana ibha, zinendawo ezinkulu ezikudesheni.',
  },
  centered: {
    label: 'Ibhrendi esemaphakathi',
    description: 'Igama lakho ne-logo phakathi nangaphansi kwezixhumanisi.',
  },
  compact: {
    label: 'Encane',
    description: 'Umugqa owodwa omncane — isikhala esiningi sokuqukethwe kwakho.',
  },
  split: {
    label: 'Ukuzulazula okuhlukanisiwe',
    description: 'Ibhrendi ngakwesokunxele, imenyu nezenzo ngakwesokudla.',
  },
};

const HEADER_XH: Record<HeaderVariantId, VariantCopy> = {
  balanced: {
    label: 'Ibha ezoloyiso',
    description: 'Ilogo kunye nokukhangela zabelana ibha, zininzi kwizikrini ezinkulu.',
  },
  centered: {
    label: 'Ibhrendi esentliziyweni',
    description: 'Igama lakho ne-logo phakathi kunye neekhonkco ngezantsi.',
  },
  compact: {
    label: 'Ncinci',
    description: 'Umqolo omnye omfishane — indawo emininzi yomxholo wakho.',
  },
  split: {
    label: 'Ukukhangela okwahluliweyo',
    description: 'Ibhrendi kwicala lasekhohlo, imenyu nezenzo kwicala lasekunene.',
  },
};

const FOOTER_EN: Record<FooterVariantId, VariantCopy> = {
  standard: {
    label: 'Standard',
    description: 'Copyright and optional newsletter side by side.',
  },
  minimal: {
    label: 'Minimal line',
    description: 'One simple line — quiet and unobtrusive.',
  },
  columns: {
    label: 'Multi-column',
    description: 'Grouped link columns with your business details.',
  },
};

const FOOTER_AF: Record<FooterVariantId, VariantCopy> = {
  standard: {
    label: 'Standaard',
    description: 'Kopiereg en opsionele nuusbrief langs mekaar.',
  },
  minimal: {
    label: 'Minimale reël',
    description: 'Een eenvoudige reël — stil en onopvallend.',
  },
  columns: {
    label: 'Veelkolom',
    description: 'Gegroepeerde skakel-kolomme met jou besonderhede.',
  },
};

const FOOTER_ZU: Record<FooterVariantId, VariantCopy> = {
  standard: {
    label: 'Okujwayelekile',
    description: 'Ilungelo lokushicilela kanye nencwadi yezindaba eceleni.',
  },
  minimal: {
    label: 'Umugqa omncane',
    description: 'Umugqa owodwa olula — othule futhi ongagqikazi.',
  },
  columns: {
    label: 'Amakholomu amaningi',
    description: 'Amakholomu wezixhumanisi ahlangene nemininingwane yakho.',
  },
};

const FOOTER_XH: Record<FooterVariantId, VariantCopy> = {
  standard: {
    label: 'Okuqhelekileyo',
    description: 'Ilungelo lokushicilela kunye nencwadi yezindaba ecaleni.',
  },
  minimal: {
    label: 'Umqolo omncinane',
    description: 'Umqolo omnye olula — othuleyo kwaye onganyanzisi.',
  },
  columns: {
    label: 'Iikholamu ezininzi',
    description: 'Iikholamu zeenkcukacha ezidityanisiweyo nomxholo wakho.',
  },
};

function langKey(lang?: string): ScriptedChatLang {
  const l = (lang || 'en').toLowerCase();
  if (l.startsWith('af')) return 'af';
  if (l.startsWith('zu')) return 'zu';
  if (l.startsWith('xh')) return 'xh';
  return 'en';
}

export function headerVariantCopy(
  lang: string | undefined,
  id: HeaderVariantId
): VariantCopy {
  const table =
    langKey(lang) === 'af'
      ? HEADER_AF
      : langKey(lang) === 'zu'
        ? HEADER_ZU
        : langKey(lang) === 'xh'
          ? HEADER_XH
          : HEADER_EN;
  return table[id];
}

export function footerVariantCopy(
  lang: string | undefined,
  id: FooterVariantId
): VariantCopy {
  const table =
    langKey(lang) === 'af'
      ? FOOTER_AF
      : langKey(lang) === 'zu'
        ? FOOTER_ZU
        : langKey(lang) === 'xh'
          ? FOOTER_XH
          : FOOTER_EN;
  return table[id];
}
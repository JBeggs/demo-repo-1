import type { OnboardingState } from './types';
import type { AnswerFixProposal } from './onboarding-answer-review-types';
import {
  parseEmailInput,
  parseHttpUrlInput,
  parseSaPhoneInput,
} from './onboarding-field-validation';
import { isFeatureConsentPhaseComplete } from '@/lib/commerce/feature-consent';
import { contactIsPhoneOnly } from './onboarding-contact';
import { isScriptedChatLang, asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { answerReviewFieldLabel, answerReviewText } from '@/lib/i18n/answer-review-copy';

const PASSWORD_LIKE = /password saved|saved securely|•{3,}/i;
const BOGUS_NAME = /^(test|asdf|dfdf|n\/a|none|password)/i;

function push(
  list: AnswerFixProposal[],
  proposal: Omit<AnswerFixProposal, 'id' | 'source'> & { source?: AnswerFixProposal['source'] }
) {
  list.push({
    id: `fix-${list.length + 1}`,
    source: proposal.source ?? 'rules',
    field: proposal.field,
    fieldLabel: proposal.fieldLabel,
    currentValue: proposal.currentValue,
    suggestedValue: proposal.suggestedValue,
    reason: proposal.reason,
  });
}

function socialFields(state: OnboardingState): { key: string; label: string; value?: string }[] {
  const s = state.social || {};
  return [
    { key: 'social.instagram', label: 'Instagram URL', value: s.instagram },
    { key: 'social.facebook', label: 'Facebook URL', value: s.facebook },
    { key: 'social.twitter', label: 'Twitter URL', value: s.twitter },
    { key: 'social.linkedin', label: 'LinkedIn URL', value: s.linkedin },
    { key: 'social.website', label: 'Website URL', value: s.website },
  ].filter((r) => r.value?.trim());
}

export function ruleBasedAnswerFixes(state: OnboardingState): AnswerFixProposal[] {
  const fixes: AnswerFixProposal[] = [];
  const lang = asScriptedChatLang(state.chatLanguage);
  const label = (field: string) => answerReviewFieldLabel(lang, field) ?? field;
  const t = (key: Parameters<typeof answerReviewText>[1]) => answerReviewText(lang, key);

  if (state.email && !parseEmailInput(state.email).ok) {
    push(fixes, {
      field: 'email',
      fieldLabel: label('email'),
      currentValue: state.email,
      suggestedValue: '',
      reason: t('invalidEmail'),
    });
  }
  if (
    state.contactEmail &&
    !parseEmailInput(state.contactEmail).ok &&
    !contactIsPhoneOnly(state)
  ) {
    push(fixes, {
      field: 'contactEmail',
      fieldLabel: label('contactEmail'),
      currentValue: state.contactEmail,
      suggestedValue: state.email && parseEmailInput(state.email).ok ? state.email : '',
      reason: t('invalidContactEmail'),
    });
  }
  if (state.contactPhone && !state.contactPhoneSkipped && !parseSaPhoneInput(state.contactPhone).ok) {
    push(fixes, {
      field: 'contactPhone',
      fieldLabel: label('contactPhone'),
      currentValue: state.contactPhone,
      suggestedValue: '',
      reason: t('invalidPhone'),
    });
  }

  const name = state.companyName?.trim() || '';
  if (name && (PASSWORD_LIKE.test(name) || BOGUS_NAME.test(name))) {
    push(fixes, {
      field: 'companyName',
      fieldLabel: label('companyName'),
      currentValue: name,
      suggestedValue: '',
      reason: t('placeholderName'),
    });
  }

  for (const row of socialFields(state)) {
    const v = row.value!.trim();
    if (!parseHttpUrlInput(v).ok) {
      push(fixes, {
        field: row.key,
        fieldLabel: label(row.key),
        currentValue: v,
        suggestedValue: v.startsWith('http') ? v : `https://${v.replace(/^\/+/, '')}`,
        reason: t('socialUrl'),
      });
    }
  }

  for (const key of ['about', 'contact', 'shop'] as const) {
    const hero = state.pageContent?.[key];
    if (!hero?.heading?.trim() || !hero?.intro?.trim()) {
      push(fixes, {
        field: `pageContent.${key}`,
        fieldLabel: label(`pageContent.${key}`),
        currentValue:
          hero?.heading?.trim() || hero?.intro?.trim()
            ? [
                hero?.heading?.trim() ? `${t('heading')}: ${hero.heading.trim()}` : '',
                hero?.intro?.trim() ? `${t('intro')}: ${hero.intro.trim()}` : '',
              ]
                .filter(Boolean)
                .join(' · ')
            : t('empty'),
        suggestedValue: '',
        reason: t('pageMissing'),
      });
    }
  }

  if (
    state.chatLanguage &&
    isScriptedChatLang(state.chatLanguage) &&
    state.companyName &&
    /[àáâãäåæçèéêëìíîïñòóôõöùúûüý]/i.test(state.companyName) &&
    state.chatLanguage === 'en'
  ) {
    push(fixes, {
      field: 'companyName',
      fieldLabel: label('companyName'),
      currentValue: state.companyName,
      suggestedValue: state.companyName,
      reason: t('accentName'),
    });
  }

  if (isFeatureConsentPhaseComplete(state)) {
    const consent = state.featureConsent || {};
    if (consent.online_card_checkout && consent.whatsapp_email_enquiries === false) {
      push(fixes, {
        field: 'featureConsent',
        fieldLabel: label('featureConsent'),
        currentValue: t('featureCurrent'),
        suggestedValue: '',
        reason: t('featureNoEnquiries'),
      });
    }
  }

  return fixes;
}
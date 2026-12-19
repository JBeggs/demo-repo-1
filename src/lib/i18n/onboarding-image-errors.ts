import type { AiImageErrorCode } from '@/lib/server/ai-image-errors';
import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';
import { onboardingImageAllowanceExceededMessage } from './onboarding-image-allowance';

const EN: Record<AiImageErrorCode, string> = {
  image_api_key_missing:
    'Image service key not set up yet. Ask your site admin to configure it, or upload your own image.',
  image_model_unavailable: 'Image model not available right now. Try again in a few minutes.',
  image_allowance_exceeded: onboardingImageAllowanceExceededMessage('en'),
  image_timeout:
    'Logo generation is taking longer than expected. Try again or skip for now.',
  image_request_too_large:
    'The request was too large for the server (often photos in the draft). Try again — we only send text fields now — or upload your own image.',
  image_content_filtered:
    'The image was blocked by the content filter. Try different wording or upload your own.',
  image_run_failed:
    'The image agent run did not finish successfully. Try again or upload your own image.',
  image_provider_error: 'Image generation failed. Try again or upload your own.',
};

const AF: Record<AiImageErrorCode, string> = {
  image_api_key_missing:
    'Beeldverskaffer-sleutel is nog nie opgestel nie. Vra jou werfadmin, of laai jou eie beeld op.',
  image_model_unavailable: 'Beeldmodel is nie nou beskikbaar nie. Probeer oor ’n paar minute weer.',
  image_allowance_exceeded: onboardingImageAllowanceExceededMessage('af'),
  image_timeout:
    'Logo-generering neem langer as verwag. Probeer weer of slaan vir eers oor.',
  image_request_too_large:
    'Die versoek was te groot vir die bediener. Probeer weer of laai jou eie beeld op.',
  image_content_filtered:
    'Die beeld is deur die inhoudfilter geblokkeer. Probeer ander woorde of laai jou eie op.',
  image_run_failed:
    'Die beeldagent-loop het nie suksesvol klaar gemaak nie. Probeer weer of laai jou eie beeld op.',
  image_provider_error: 'Beeldgenerering het misluk. Probeer weer of laai jou eie op.',
};

const ZU: Record<AiImageErrorCode, string> = {
  image_api_key_missing:
    'Ukhiye wensiza lwezithombe awukamiswanga. Buza umlawuli wesayithi, noma layisha isithombe sakho.',
  image_model_unavailable: 'Imodeli yezithombe ayitholakali manje. Zama futhi emizuzwini embalwa.',
  image_allowance_exceeded: onboardingImageAllowanceExceededMessage('zu'),
  image_timeout:
    'Ukwenza ilogo kuthatha isikhathi eside kunokulindelekile. Zama futhi noma yeqa okwamanje.',
  image_request_too_large:
    'Isicelo sikhulu kakhulu. Zama futhi noma layisha isithombe sakho.',
  image_content_filtered:
    'Isithombe sivinjelwe isihlungi sokuqukethwe. Zama amagama ahlukile noma layisha okwakho.',
  image_run_failed:
    'I-agent yezithombe ayiqedanga ngempumelelo. Zama futhi noma layisha isithombe sakho.',
  image_provider_error: 'Ukwenza isithombe kuhlulekile. Zama futhi noma layisha okwakho.',
};

const XH: Record<AiImageErrorCode, string> = {
  image_api_key_missing:
    'Isitshixo senkonzo yemifanekiso asikamiswanga. Buza umlawuli wesayithi, okanye layisha eyakho.',
  image_model_unavailable: 'Imodeli yemifanekiso ayifumaneki ngoku. Zama kwakhona emva kwexeshana.',
  image_allowance_exceeded: onboardingImageAllowanceExceededMessage('xh'),
  image_timeout:
    'Ukwenza ilogo kuthatha ixesha elide kunokulindelekile. Zama kwakhona okanye yeqa okwangoku.',
  image_request_too_large:
    'Isicelo sikhulu kakhulu. Zama kwakhona okanye layisha eyakho.',
  image_content_filtered:
    'Umfanekiso uvalelwe ngumphanda wokuqukethwe. Zama amagama ahlukileyo okanye layisha eyakho.',
  image_run_failed:
    'Umjelo we-agent yemifanekiso awugqibanga ngempumelelo. Zama kwakhona okanye layisha eyakho.',
  image_provider_error: 'Ukwenza umfanekiso akuphumelelanga. Zama kwakhona okanye layisha eyakho.',
};

const TABLE: Record<ScriptedChatLang, Record<AiImageErrorCode, string>> = {
  en: EN,
  af: AF,
  zu: ZU,
  xh: XH,
};

const EN_TIMEOUT_BANNER =
  'Banner generation is taking longer than expected. Try again or skip for now.';
const AF_TIMEOUT_BANNER =
  'Banier-generering neem langer as verwag. Probeer weer of slaan vir eers oor.';
const ZU_TIMEOUT_BANNER =
  'Ukwenza isibhengezo kuthatha isikhathi eside kunokulindelekile. Zama futhi noma yeqa okwamanje.';
const XH_TIMEOUT_BANNER =
  'Ukwenza isibhengezo kuthatha ixesha elide kunokulindelekile. Zama kwakhona okanye yeqa okwangoku.';

function timeoutMessage(lang: string | undefined, kind?: 'logo' | 'banner'): string {
  const scripted = asScriptedChatLang(lang);
  if (kind === 'banner') {
    const bannerTable: Record<ScriptedChatLang, string> = {
      en: EN_TIMEOUT_BANNER,
      af: AF_TIMEOUT_BANNER,
      zu: ZU_TIMEOUT_BANNER,
      xh: XH_TIMEOUT_BANNER,
    };
    return bannerTable[scripted] ?? EN_TIMEOUT_BANNER;
  }
  const table = TABLE[scripted] ?? EN;
  return table.image_timeout;
}

export function onboardingImageErrorMessage(
  lang: string | undefined,
  code: AiImageErrorCode,
  kind?: 'logo' | 'banner'
): string {
  if (code === 'image_timeout') {
    return timeoutMessage(lang, kind);
  }
  const table = TABLE[asScriptedChatLang(lang)] ?? EN;
  return table[code] ?? EN[code];
}
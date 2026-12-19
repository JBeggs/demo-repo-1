import { AI_CREDIT_PACKS, AI_PLANS } from '@/config/ai-allowances';
import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';

const startZar = AI_PLANS.start.priceZar;
const packZar = AI_CREDIT_PACKS[0]?.priceZar ?? 49;

const MESSAGES: Record<ScriptedChatLang, string> = {
  en: `You've used all your monthly AI edits for the Free plan (${AI_PLANS.free.monthlyEdits}/month). Upgrade to Start (R${startZar}/month) for more, or buy credit packs from R${packZar}. Upload your own image or skip — you can continue without generating.`,
  af: `Jy het al jou maandelikse KI-redigerings vir die Gratis-plan (${AI_PLANS.free.monthlyEdits}/maand) gebruik. Gradeer op na Begin (R${startZar}/maand) vir meer, of koop kredietpakkette vanaf R${packZar}. Laai jou eie beeld op of slaan oor — jy kan sonder generering voortgaan.`,
  zu: `Useqede zonke ukuhlelwa kwe-AI kwanyanga zekhadi le-Mahhala (${AI_PLANS.free.monthlyEdits}/inyanga). Thuthukela ku-Start (R${startZar}/inyanga) noma uthenge amaphakethe ekredithi kusukela ku-R${packZar}. Layisha isithombe sakho noma weqa — ungaqhubeka ngaphandle kokukhiqiza.`,
  xh: `Useqede zonke uhlengahlengiso lwe-AI lwenyanga yoplani yasimahla (${AI_PLANS.free.monthlyEdits}/inyanga). Nyukela kwi-Start (R${startZar}/inyanga) okanye uthenge amapakethi ekredithi ukusuka ku-R${packZar}. Layisha umfanekiso wakho okanye yeqa — ungaqhubeka ngaphandle kokwenza.`,
};

export function onboardingImageAllowanceExceededMessage(language?: string): string {
  const lang = asScriptedChatLang(language);
  return MESSAGES[lang] ?? MESSAGES.en;
}
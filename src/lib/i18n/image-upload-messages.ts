import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  IMAGE_UPLOAD_MAX_BYTES,
  type ImageUploadRejectReason,
  formatMegabytes,
} from '@/lib/uploads/image-upload-policy';

const TYPE_TYPES_EN = 'JPEG, PNG, WebP or SVG';
const TYPE_TYPES_ZU = 'i-JPEG, i-PNG, i-WebP noma i-SVG';

/** Visible beside pickers before a file is chosen. */
export function imageUploadLimitsHint(lang: ScriptedChatLang): string {
  if (lang === 'zu') {
    return `${TYPE_TYPES_ZU} kuphela. Ubukhulu obuphezulu: 5 MB ngefayela.`;
  }
  return `${TYPE_TYPES_EN} only. Max 5 MB per file.`;
}

export function imageUploadTypeRejectMessage(fileName: string, lang: ScriptedChatLang): string {
  const types = lang === 'zu' ? TYPE_TYPES_ZU : TYPE_TYPES_EN;
  if (lang === 'zu') {
    return `${fileName} ayivunyelwe. Sebenzisa ${types}.`;
  }
  return `${fileName} is not allowed. Use ${types}.`;
}

export function imageUploadSizeRejectMessage(fileName: string, sizeBytes: number, lang: ScriptedChatLang): string {
  const sizeLabel = formatMegabytes(sizeBytes);
  if (lang === 'zu') {
    return `${fileName} ingu-${sizeLabel}. Umkhawulo ungu-5 MB.`;
  }
  return `${fileName} is ${sizeLabel}. The limit is 5 MB.`;
}

export function imageUploadRejectAlertMessage(
  fileName: string,
  reason: ImageUploadRejectReason,
  sizeBytes: number,
  lang: ScriptedChatLang
): string {
  if (reason === 'type') return imageUploadTypeRejectMessage(fileName, lang);
  return imageUploadSizeRejectMessage(fileName, sizeBytes, lang);
}

export function imageUploadRejectAlerts(
  rejected: Array<{ file: File; reason: ImageUploadRejectReason }>,
  lang: ScriptedChatLang
): string[] {
  return rejected.map(({ file, reason }) =>
    imageUploadRejectAlertMessage(file.name, reason, file.size, lang)
  );
}

export function imageUploadServerTypeError(): string {
  return `Image type is not allowed. Use JPEG, PNG, WebP or SVG.`;
}

export function imageUploadServerSizeError(): string {
  return `Image is larger than ${formatMegabytes(IMAGE_UPLOAD_MAX_BYTES)}. The limit is 5 MB.`;
}
/** The image could not be saved in this browser, so it would be lost on reload. */
export function imageUploadStoreFailedMessage(lang: ScriptedChatLang, detail: string): string {
  const reason = detail.trim();
  if (lang === 'af') {
    return `Die prent kon nie in hierdie blaaier gestoor word nie, so dit is nie bygevoeg nie. Probeer weer of gebruik 'n ander blaaier. (${reason})`;
  }
  if (lang === 'zu') {
    return `Isithombe asikwazanga ukulondolozwa kulesi siphequluli, ngakho asifakiwe. Zama futhi noma usebenzise esinye isiphequluli. (${reason})`;
  }
  if (lang === 'xh') {
    return `Umfanekiso awukwazanga kugcinwa kwesi sikhangeli, ngoko awufakwanga. Zama kwakhona okanye usebenzise esinye isikhangeli. (${reason})`;
  }
  return `The image could not be saved in this browser, so it was not added. Try again or use another browser. (${reason})`;
}

export const YOCO_SIGNUP_URL = 'https://www.yoco.com';
export const PAYFAST_SIGNUP_URL = 'https://www.payfast.io';

export type CardPaymentProvider = 'yoco' | 'payfast';

export function signupUrlForProvider(provider: CardPaymentProvider): string {
  return provider === 'yoco' ? YOCO_SIGNUP_URL : PAYFAST_SIGNUP_URL;
}
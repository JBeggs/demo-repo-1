export function emailNotVerifiedMessage(email: string): string {
  return (
    `The address ${email} is already registered but email verification is not complete. ` +
    `If you can open that inbox, use the verification link, then launch again with the same password.\n\n` +
    `If you cannot access that inbox (for example a test or shared Gmail you do not control), ` +
    `go back to review, choose a different owner email you can verify, and launch again.`
  );
}

export function emailAlreadyRegisteredMessage(email: string): string {
  return (
    `The email ${email} is already registered on 3Pillars.\n\n` +
    `• If this is your account: open review → **Account**, enter the correct owner password, save, then launch again.\n` +
    `• If you do not know that password: change **Owner account email** on the Account tab (not customer Contact email), save, then launch again.`
  );
}

export function emailRegisteredWrongPasswordMessage(email: string): string {
  return (
    `3Pillars already has an account for ${email}, but the owner password in this session does not match.\n\n` +
    `That often happens after an earlier launch attempt created the account and then failed on a later step. ` +
    `Open review → **Account**, enter the same password you used when you first entered this email, save, then launch again.\n\n` +
    `If you changed the password here after the account was created, use the password from the first attempt, or choose a different owner email.`
  );
}
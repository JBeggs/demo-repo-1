/** Whether the full-screen reset overlay should open for a reset-status poll response. */
export function shouldShowResetProgressOverlayForStatus(
  resetActiveInTab: boolean,
  resOk: boolean,
  phase?: string,
  step?: string
): boolean {
  if (!resOk) {
    return resetActiveInTab;
  }
  if (phase === 'error' || step === 'failed') {
    return resetActiveInTab;
  }
  if (phase === 'executing' || phase === 'approved') {
    return true;
  }
  return false;
}
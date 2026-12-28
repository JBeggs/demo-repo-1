export function showTerminalBlinkCursor(input: {
  ready: boolean;
  disabled?: boolean;
  empty: boolean;
  focused: boolean;
}): boolean {
  return Boolean(input.ready && !input.disabled && input.empty && !input.focused);
}
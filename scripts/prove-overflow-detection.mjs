/**
 * Documents that maxRight-based overflow detection catches the pre-fix layout bug.
 * Simulates the old layout (main wider than viewport) — the check must fail.
 */
const clientWidth = 390;
const before = { scrollWidth: 390, maxRight: 580 };
const pass =
  before.scrollWidth <= clientWidth + 1 && before.maxRight <= clientWidth + 1;
if (pass) {
  console.error('expected simulated before-metrics to fail overflow check');
  process.exit(1);
}
const after = { scrollWidth: 390, maxRight: 390 };
const passAfter =
  after.scrollWidth <= clientWidth + 1 && after.maxRight <= clientWidth + 1;
if (!passAfter) {
  console.error('expected after-metrics to pass overflow check');
  process.exit(1);
}
console.log('ok: before fails (maxRight=580), after passes (maxRight=390)');
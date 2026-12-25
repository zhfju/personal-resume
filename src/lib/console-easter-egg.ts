let hasPrintedConsoleEasterEgg = false;

const ASCII_LINE_CAT = [
  '    /\\_/\\  ',
  '   ( o.o )  zhou — Keep it simple, keep it real.',
  '    > ^ <  ',
].join('\n');

const STACK_SUMMARY =
  'Stack: React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · Base UI · TanStack Router';

const DEVELOPER_NOTE =
  'Hi curious dev (˶• ֊ •˶) Source: https://github.com/zhfju/personal-resume — try petting the cat or classic arrow keys.';

export function initConsoleEasterEgg(): void {
  if (typeof window === 'undefined' || hasPrintedConsoleEasterEgg) {
    return;
  }
  hasPrintedConsoleEasterEgg = true;

  console.log(
    `%c${ASCII_LINE_CAT}\n%c${STACK_SUMMARY}\n%c${DEVELOPER_NOTE}`,
    'color: #9DA4FF; font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 12px; font-weight: 600; line-height: 1.45;',
    'color: #F2F4FA; font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; line-height: 1.6;',
    'color: #8891A7; font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 11px; line-height: 1.6;',
  );
}

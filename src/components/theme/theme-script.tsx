import { THEME_STORAGE_KEY } from '@/lib/theme/constants';

/** Inline script to set `.dark` before first paint (avoids flash). */
export function ThemeScript() {
  const script = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var s=localStorage.getItem(k);var d=document.documentElement;var dark=false;if(s==='dark')dark=true;else if(s==='light')dark=false;else if(window.matchMedia){dark=window.matchMedia('(prefers-color-scheme: dark)').matches;}else{dark=false;}if(dark)d.classList.add('dark');else d.classList.remove('dark');}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
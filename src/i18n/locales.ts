// Add a locale here when you ship its first translated page.
// `dir` controls the URL prefix: 'en' lives at the root (no prefix);
// other languages live under /<dir>/.
// Contributors: see CONTRIBUTING.md for the translation workflow.

export interface Locale {
  code: string;       // BCP-47 code, e.g. "en", "ja", "zh-Hans"
  label: string;      // human-readable label, e.g. "English"
  dir: '' | string;   // URL prefix, e.g. "" or "ja"
  enabled: boolean;   // flip to true once at least one page exists in this locale
}

export const LOCALES: Locale[] = [
  { code: 'en',      label: 'English',           dir: '',      enabled: true  },
  { code: 'ja',      label: '日本語',             dir: 'ja',    enabled: true  },
  { code: 'zh',      label: '简体中文',           dir: 'zh',    enabled: true  },
  { code: 'ko',      label: '한국어',             dir: 'ko',    enabled: false },
  { code: 'es',      label: 'Español',           dir: 'es',    enabled: false },
];

export const DEFAULT_LOCALE = 'en';

export function enabledLocales(): Locale[] {
  return LOCALES.filter((l) => l.enabled);
}

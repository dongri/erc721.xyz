import { LOCALES, DEFAULT_LOCALE, type Locale } from './locales';

const DEFAULT: Locale = LOCALES.find((l) => l.code === DEFAULT_LOCALE)!;

/** Detect the active locale from a URL pathname like "/ja/spec/". */
export function getLocaleFromPath(pathname: string): Locale {
  const seg = pathname.replace(/^\/+|\/+$/g, '').split('/')[0] ?? '';
  const match = LOCALES.find((l) => l.dir && l.dir === seg);
  return match ?? DEFAULT;
}

/** Strip the locale prefix from a path. "/ja/spec/" → "/spec/" */
export function stripLocale(pathname: string): string {
  for (const locale of LOCALES) {
    if (!locale.dir) continue;
    const prefix = '/' + locale.dir;
    if (pathname === prefix) return '/';
    if (pathname.startsWith(prefix + '/')) return pathname.slice(prefix.length);
  }
  return pathname || '/';
}

/** Build a path in the given locale, preserving the page. */
export function pathInLocale(currentPath: string, target: Locale): string {
  const base = stripLocale(currentPath);
  if (!target.dir) return base;
  return `/${target.dir}${base === '/' ? '/' : base}`;
}

/** Localize an in-app path. "/spec/" + ja → "/ja/spec/". */
export function localizedPath(locale: Locale, path: string): string {
  if (!locale.dir) return path;
  if (path === '/') return `/${locale.dir}/`;
  return `/${locale.dir}${path}`;
}

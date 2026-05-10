// Shared chrome strings (nav, footer). Page-level prose is translated inline
// in each `src/pages/<locale>/...` file because most content is long-form.

export const STRINGS: Record<string, Record<string, string>> = {
  en: {
    'nav.home':           'home',
    'nav.spec':           'spec',
    'nav.history':        'history',
    'nav.viewer':         'viewer',

    'footer.tagline':     'An engineer-focused explainer of the ERC-721 NFT standard, with a live on-chain viewer.',
    'footer.read':        'read',
    'footer.try':         'try',
    'footer.contribute':  'contribute',
    'footer.spec':        'ERC-721 spec',
    'footer.history':     'NFT history',
    'footer.viewer':      'NFT viewer',
    'footer.github':      'GitHub',
    'footer.translate':   'Translate',
    'footer.issues':      'Issues',
    'footer.license':     'MIT License',
  },
  ja: {
    'nav.home':           'ホーム',
    'nav.spec':           '仕様',
    'nav.history':        '歴史',
    'nav.viewer':         'ビューア',

    'footer.tagline':     'エンジニア視点で解説する ERC-721 NFT 規格と、ライブのオンチェーン・ビューア。',
    'footer.read':        '読む',
    'footer.try':         '試す',
    'footer.contribute':  '貢献する',
    'footer.spec':        'ERC-721 仕様',
    'footer.history':     'NFT の歴史',
    'footer.viewer':      'NFT ビューア',
    'footer.github':      'GitHub',
    'footer.translate':   '翻訳する',
    'footer.issues':      'Issues',
    'footer.license':     'MIT ライセンス',
  },
  zh: {
    'nav.home':           '首页',
    'nav.spec':           '规范',
    'nav.history':        '历史',
    'nav.viewer':         '查看器',

    'footer.tagline':     '面向工程师的 ERC-721 NFT 标准说明,内置链上查看器。',
    'footer.read':        '阅读',
    'footer.try':         '体验',
    'footer.contribute':  '贡献',
    'footer.spec':        'ERC-721 规范',
    'footer.history':     'NFT 历史',
    'footer.viewer':      'NFT 查看器',
    'footer.github':      'GitHub',
    'footer.translate':   '翻译',
    'footer.issues':      'Issues',
    'footer.license':     'MIT 许可证',
  },
};

export function t(locale: string, key: string): string {
  return STRINGS[locale]?.[key] ?? STRINGS.en[key] ?? key;
}

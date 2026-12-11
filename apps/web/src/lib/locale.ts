// Ngôn ngữ và đường dẫn theo ngôn ngữ (ADR-0018): tiếng Việt là mặc định, nằm ở gốc URL (/posts/…); tiếng Anh dưới
// tiền tố /en (/en/posts/…). Module nhẹ, không mang bộ chữ: script phía trình duyệt import được mà không kéo theo
// từ điển (bộ chữ giao diện ở lib/i18n.ts).

export const LOCALES = ['vi', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'vi';

/** Giá trị `<html lang>` / `inLanguage` / `<language>` của RSS. */
export const HTML_LANG: Record<Locale, string> = { vi: 'vi', en: 'en' };
/** `og:locale`. */
export const OG_LOCALE: Record<Locale, string> = { vi: 'vi_VN', en: 'en_US' };
/** Locale cho `toLocaleDateString` / `localeCompare`. */
export const DATE_LOCALE: Record<Locale, string> = { vi: 'vi-VN', en: 'en-US' };

export function isLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (LOCALES as readonly string[]).includes(v);
}

const EN_PREFIX = /^\/en(?=\/|$)/;

/** Ngôn ngữ của một đường dẫn: bắt đầu bằng `/en` (đúng đoạn, không phải `/english`) → 'en', còn lại 'vi'. */
export function localeFromPath(pathname: string): Locale {
  return EN_PREFIX.test(pathname) ? 'en' : DEFAULT_LOCALE;
}

/** Đường dẫn nội bộ (dạng tiếng Việt, bắt đầu bằng "/") → đường dẫn của `locale`. Gốc "/" tiếng Anh là "/en". */
export function localizePath(path: string, locale: Locale): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  if (locale === DEFAULT_LOCALE) return p;
  return p === '/' ? '/en' : `/en${p}`;
}

/** Bỏ tiền tố ngôn ngữ: "/en/posts/x" → "/posts/x", "/en" → "/". Đường dẫn tiếng Việt giữ nguyên. */
export function stripLocale(pathname: string): string {
  if (!EN_PREFIX.test(pathname)) return pathname;
  return pathname.replace(EN_PREFIX, '') || '/';
}

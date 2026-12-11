// Chữ giao diện theo ngôn ngữ (ADR-0018). Chỉ dùng lúc build (trang/component .astro); script phía trình duyệt dùng
// i18n/client.ts để không đóng gói cả từ điển. Ngôn ngữ của một trang suy ra từ đường dẫn của nó, nên component
// dùng chung không cần nhận thêm prop.
import { en } from '../i18n/en';
import { type Messages, vi } from '../i18n/vi';
import { type Locale, localeFromPath, localizePath } from './locale';

export * from './locale';
export type { Messages };

const MESSAGES: Record<Locale, Messages> = { vi, en };

/** Bộ chữ giao diện của `locale`. */
export const ui = (locale: Locale): Messages => MESSAGES[locale];

/** Tiện cho component .astro: ngôn ngữ, bộ chữ và hàm dựng link theo URL của trang. */
export function i18nFor(url: URL) {
  // Máy chủ xem trước chạy dưới base `/preview` (astro.preview.config.mjs): bỏ base trước khi xét tiền tố /en.
  const base = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');
  const path =
    base && url.pathname.startsWith(`${base}/`) ? url.pathname.slice(base.length) : url.pathname;
  const locale = localeFromPath(path);
  return { locale, m: ui(locale), href: (p: string) => localizePath(p, locale) };
}

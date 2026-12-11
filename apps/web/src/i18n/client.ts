// Chữ cho script phía trình duyệt (lightbox, tìm kiếm, chia sẻ, theme, ghi nguồn khi sao chép).
// Tách khỏi vi.ts/en.ts để bundle JS chỉ mang vài chục chuỗi này. Ngôn ngữ lấy từ <html lang> của trang.

import type { Locale } from '../lib/locale';

const vi = {
  themeLight: 'Sáng',
  themeDark: 'Tối',
  themeSwitchTo: (mode: string) => `Chuyển sang chế độ ${mode.toLowerCase()}`,
  copied: 'Đã sao chép liên kết.',
  copyFailed: 'Không sao chép được — hãy chép từ thanh địa chỉ.',
  source: 'Nguồn',
  searching: 'Đang tìm…',
  searchResults: (n: number, q: string, max: number) =>
    `${n} kết quả cho “${q}”${n > max ? ` (hiện ${max} đầu tiên)` : ''}.`,
  searchNone: (q: string) => `Không có bài nào khớp “${q}”.`,
  searchError: 'Không tải được dữ liệu tìm kiếm. Thử tải lại trang.',
  lbDialog: 'Xem ảnh',
  lbClose: 'Đóng',
  lbZoomGroup: 'Phóng to / thu nhỏ',
  lbZoomOut: 'Thu nhỏ',
  lbZoomIn: 'Phóng to',
  lbZoomReset: (pct: string) => `${pct} — về kích thước vừa khung`,
  lbPrev: 'Ảnh trước',
  lbNext: 'Ảnh sau',
};

export type ClientMessages = typeof vi;

const en: ClientMessages = {
  themeLight: 'Light',
  themeDark: 'Dark',
  themeSwitchTo: (mode: string) => `Switch to ${mode.toLowerCase()} mode`,
  copied: 'Link copied.',
  copyFailed: 'Could not copy — please copy it from the address bar.',
  source: 'Source',
  searching: 'Searching…',
  searchResults: (n: number, q: string, max: number) =>
    `${n} ${n === 1 ? 'result' : 'results'} for “${q}”${n > max ? ` (showing the first ${max})` : ''}.`,
  searchNone: (q: string) => `No posts match “${q}”.`,
  searchError: 'Could not load search data. Try reloading the page.',
  lbDialog: 'Image viewer',
  lbClose: 'Close',
  lbZoomGroup: 'Zoom in / out',
  lbZoomOut: 'Zoom out',
  lbZoomIn: 'Zoom in',
  lbZoomReset: (pct: string) => `${pct} — fit to screen`,
  lbPrev: 'Previous image',
  lbNext: 'Next image',
};

/** Ngôn ngữ của trang hiện tại (`<html lang>`): 'en…' → tiếng Anh, còn lại tiếng Việt. */
export function pageLocale(doc: Document = document): Locale {
  return doc.documentElement.lang.toLowerCase().startsWith('en') ? 'en' : 'vi';
}

export const clientMessages = (locale: Locale): ClientMessages => (locale === 'en' ? en : vi);

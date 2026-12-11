// Nút Sáng/Tối ở Header. Tuân CSP (script-src 'self'): không inline, không thư viện ngoài.
// Lựa chọn lưu ở localStorage ('retro-theme'); chưa chọn thì theo cài đặt sáng/tối của máy (prefers-color-scheme).
// public/theme-init.js áp lại trước khi vẽ để không chớp màu.
// DEFAULT_THEME là bộ màu ở :root của global.css → gỡ thuộc tính data-theme thay vì đặt giá trị.
import { clientMessages, pageLocale } from '../i18n/client';

export const THEMES = [
  { id: 'light', label: 'Sáng' },
  { id: 'dark', label: 'Tối' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];
export const DEFAULT_THEME: ThemeId = 'light';
const KEY = 'retro-theme';

export function isThemeId(v: unknown): v is ThemeId {
  return THEMES.some((t) => t.id === v);
}

export function applyTheme(id: ThemeId, root: HTMLElement = document.documentElement): void {
  if (id === DEFAULT_THEME) root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', id);
  syncThemeColor(root);
}

/** Đồng bộ <meta name="theme-color"> (màu thanh địa chỉ trên điện thoại) với --ink của chế độ đang áp. */
function syncThemeColor(root: HTMLElement): void {
  const doc = root.ownerDocument;
  const meta = doc?.querySelector('meta[name="theme-color"]');
  const color = doc?.defaultView?.getComputedStyle(root).getPropertyValue('--ink').trim();
  if (meta && color) meta.setAttribute('content', color);
}

/** Chế độ hiện hành: đã lưu → dùng; chưa lưu → theo máy. */
export function resolveTheme(stored: unknown, prefersDark: boolean): ThemeId {
  if (isThemeId(stored)) return stored;
  return prefersDark ? 'dark' : DEFAULT_THEME;
}

function readStored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function store(id: ThemeId): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* không lưu được (chế độ riêng tư…) — chế độ vẫn đổi cho phiên này */
  }
}

function label(btn: HTMLButtonElement, current: ThemeId): void {
  const m = clientMessages(pageLocale());
  const next = current === 'dark' ? m.themeLight : m.themeDark;
  btn.textContent = current === 'dark' ? `☀ ${m.themeLight}` : `☾ ${m.themeDark}`;
  btn.setAttribute('aria-label', m.themeSwitchTo(next));
  btn.setAttribute('aria-pressed', String(current === 'dark'));
}

function init(): void {
  const btn = document.querySelector<HTMLButtonElement>('.theme-toggle');
  if (!btn) return;
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  let current = resolveTheme(readStored(), prefersDark);
  applyTheme(current);
  label(btn, current);
  btn.addEventListener('click', () => {
    current = current === 'dark' ? 'light' : 'dark';
    applyTheme(current);
    store(current);
    label(btn, current);
  });
  btn.hidden = false; // chỉ hiện khi đã có JS
}

if (typeof document !== 'undefined') init();

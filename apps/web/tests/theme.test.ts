import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, THEMES, applyTheme, isThemeId, resolveTheme } from '../src/scripts/theme';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const init = readFileSync(new URL('../public/theme-init.js', import.meta.url), 'utf8');
// Chế độ mặc định là bộ màu ở :root (không có data-theme) → mọi chế độ còn lại cần khối riêng.
const others = THEMES.filter((t) => t.id !== DEFAULT_THEME);

describe('theme', () => {
  it('chỉ có hai chế độ Sáng (mặc định) và Tối', () => {
    expect(DEFAULT_THEME).toBe('light');
    expect(THEMES.map((t) => t.id)).toEqual(['light', 'dark']);
  });

  it('applyTheme đồng bộ meta theme-color với --ink của chế độ', () => {
    const meta = {
      content: '#17161b',
      setAttribute: (_k: string, v: string) => {
        meta.content = v;
      },
    };
    const root = {
      setAttribute: () => {},
      removeAttribute: () => {},
      ownerDocument: {
        querySelector: (sel: string) => (sel === 'meta[name="theme-color"]' ? meta : null),
        defaultView: { getComputedStyle: () => ({ getPropertyValue: () => ' #0a0a0c ' }) },
      },
    } as unknown as HTMLElement;
    applyTheme('dark', root);
    expect(meta.content).toBe('#0a0a0c');
  });

  it('isThemeId chỉ nhận id đã khai báo', () => {
    expect(isThemeId('dark')).toBe(true);
    expect(isThemeId('light')).toBe(true);
    expect(isThemeId('amber')).toBe(false);
    expect(isThemeId('"><script>')).toBe(false);
    expect(isThemeId(null)).toBe(false);
  });

  it('resolveTheme: đã lưu thì dùng, chưa lưu thì theo máy', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
    expect(resolveTheme('paper', false)).toBe('light'); // id cũ (8 theme trước đây) → coi như chưa chọn
  });

  it('applyTheme: chế độ mặc định gỡ thuộc tính, chế độ khác đặt data-theme', () => {
    const attrs = new Map<string, string>();
    const root = {
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      removeAttribute: (k: string) => attrs.delete(k),
    } as unknown as HTMLElement;
    applyTheme('dark', root);
    expect(attrs.get('data-theme')).toBe('dark');
    applyTheme(DEFAULT_THEME, root);
    expect(attrs.has('data-theme')).toBe(false);
  });

  it.each(others.map((t) => t.id))('%s: có khối CSS và có trong theme-init.js', (id) => {
    expect(css).toContain(`:root[data-theme="${id}"] {`);
    expect(init).toContain(`'${id}'`);
  });

  it('theme-init.js không chứa id lạ ngoài danh sách (trừ chế độ mặc định)', () => {
    const list = init.match(/var ok = \[([^\]]*)\]/)?.[1] ?? '';
    const ids = [...list.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
    expect(ids.sort()).toEqual(others.map((t) => t.id).sort());
  });
});

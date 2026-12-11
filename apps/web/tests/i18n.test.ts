import { describe, expect, it } from 'vitest';
import { clientMessages } from '../src/i18n/client';
import { en } from '../src/i18n/en';
import { vi } from '../src/i18n/vi';
import { monthLabel } from '../src/lib/archive';
import { attributionHtml, attributionText } from '../src/lib/copy-attribution';
import { formatDate } from '../src/lib/format';
import { i18nFor, localeFromPath, localizePath, stripLocale, ui } from '../src/lib/i18n';

describe('đường dẫn theo ngôn ngữ', () => {
  it('nhận tiền tố /en đúng đoạn', () => {
    expect(localeFromPath('/')).toBe('vi');
    expect(localeFromPath('/posts/abc')).toBe('vi');
    expect(localeFromPath('/en')).toBe('en');
    expect(localeFromPath('/en/')).toBe('en');
    expect(localeFromPath('/en/posts/abc')).toBe('en');
    // Slug/trang bắt đầu bằng "en" không phải tiếng Anh.
    expect(localeFromPath('/english-notes')).toBe('vi');
    expect(localeFromPath('/posts/en')).toBe('vi');
  });

  it('localizePath: tiếng Việt giữ nguyên, tiếng Anh thêm /en', () => {
    expect(localizePath('/', 'vi')).toBe('/');
    expect(localizePath('/posts/x', 'vi')).toBe('/posts/x');
    expect(localizePath('/', 'en')).toBe('/en');
    expect(localizePath('/posts/x', 'en')).toBe('/en/posts/x');
    expect(localizePath('rss.xml', 'en')).toBe('/en/rss.xml');
  });

  it('stripLocale là nghịch đảo của localizePath', () => {
    for (const p of ['/', '/posts/x', '/category/a/page/2', '/rss.xml']) {
      expect(stripLocale(localizePath(p, 'en'))).toBe(p);
      expect(stripLocale(localizePath(p, 'vi'))).toBe(p);
    }
  });

  it('i18nFor lấy ngôn ngữ từ URL trang', () => {
    const viPage = i18nFor(new URL('https://x.test/posts/a'));
    expect(viPage.locale).toBe('vi');
    expect(viPage.href('/archive')).toBe('/archive');
    const enPage = i18nFor(new URL('https://x.test/en/posts/a'));
    expect(enPage.locale).toBe('en');
    expect(enPage.m.navHome).toBe('Home');
    expect(enPage.href('/archive')).toBe('/en/archive');
  });
});

describe('bộ chữ giao diện', () => {
  it('en có đúng bộ khóa và kiểu giá trị như vi', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(vi).sort());
    for (const k of Object.keys(vi) as (keyof typeof vi)[]) {
      expect(typeof en[k], k).toBe(typeof vi[k]);
    }
  });

  it('không có chuỗi rỗng', () => {
    for (const dict of [vi, en]) {
      for (const [k, v] of Object.entries(dict)) {
        if (typeof v === 'string') expect(v.trim(), k).not.toBe('');
      }
    }
  });

  it('số nhiều tiếng Anh', () => {
    expect(ui('en').postCount(1)).toBe('1 post');
    expect(ui('en').postCount(3)).toBe('3 posts');
    expect(ui('vi').postCount(3)).toBe('3 bài');
  });

  it('chữ phía trình duyệt: hai ngôn ngữ cùng bộ khóa', () => {
    expect(Object.keys(clientMessages('en')).sort()).toEqual(
      Object.keys(clientMessages('vi')).sort(),
    );
    expect(clientMessages('en').searchResults(1, 'dos', 50)).toBe('1 result for “dos”.');
    expect(clientMessages('vi').searchResults(60, 'dos', 50)).toBe(
      '60 kết quả cho “dos” (hiện 50 đầu tiên).',
    );
  });
});

describe('định dạng theo ngôn ngữ', () => {
  it('ngày', () => {
    const iso = '2026-03-05T05:00:00Z';
    expect(formatDate(iso)).toBe(formatDate(iso, 'vi'));
    expect(formatDate(iso, 'en')).toBe('March 5, 2026');
  });

  it('nhãn tháng lưu trữ', () => {
    expect(monthLabel(2026, 3)).toBe('Tháng 3/2026');
    expect(monthLabel(2026, 3, 'en')).toBe('March 2026');
  });

  it('dòng ghi nguồn khi sao chép', () => {
    expect(attributionText('abc', 'T', 'https://x')).toBe('abc\n\nNguồn: T — https://x');
    expect(attributionText('abc', 'T', 'https://x', 'Source')).toBe('abc\n\nSource: T — https://x');
    expect(attributionHtml('<p>a</p>', 'T', 'https://x', 'Source')).toBe(
      '<p>a</p><p>Source: <a href="https://x">T</a></p>',
    );
  });
});

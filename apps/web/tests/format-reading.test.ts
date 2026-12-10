import { describe, expect, it } from 'vitest';
import { formatStamp, readingMinutes, wasUpdated } from '../src/lib/format';

describe('readingMinutes', () => {
  const words = (n: number) => Array.from({ length: n }, (_, i) => `từ${i}`).join(' ');
  it('làm tròn lên theo 200 từ/phút, tối thiểu 1', () => {
    expect(readingMinutes(`<p>${words(5)}</p>`)).toBe(1);
    expect(readingMinutes(`<p>${words(200)}</p>`)).toBe(1);
    expect(readingMinutes(`<p>${words(201)}</p>`)).toBe(2);
    expect(readingMinutes(`<h2>${words(500)}</h2>`)).toBe(3);
  });
  it('bỏ thẻ HTML và ký tự thuần dấu; rỗng → 0', () => {
    expect(readingMinutes('<img src="a.png" alt="rất dài rất dài rất dài"><p>— — —</p>')).toBe(0);
    expect(readingMinutes('')).toBe(0);
    expect(readingMinutes(null)).toBe(0);
  });
});

describe('wasUpdated', () => {
  it('chỉ true khi sửa sau ngày đăng ≥ 1 ngày', () => {
    expect(wasUpdated('2026-11-01T00:00:00Z', '2026-11-01T10:00:00Z')).toBe(false);
    expect(wasUpdated('2026-11-01T00:00:00Z', '2026-11-03T00:00:00Z')).toBe(true);
    expect(wasUpdated(null, '2026-11-03T00:00:00Z')).toBe(false);
    expect(wasUpdated('2026-11-01T00:00:00Z', null)).toBe(false);
    expect(wasUpdated('hỏng', 'hỏng')).toBe(false);
  });
});

describe('formatStamp', () => {
  it('dd.mm.yyyy, có số 0 đứng đầu', () => {
    expect(formatStamp('2026-03-05T10:00:00')).toBe('05.03.2026');
    expect(formatStamp('2026-12-09T08:00:00')).toBe('09.12.2026');
  });
  it('rỗng khi null hoặc không hợp lệ', () => {
    expect(formatStamp(null)).toBe('');
    expect(formatStamp('không phải ngày')).toBe('');
  });
});

import { describe, expect, it } from 'vitest';
import { readingProgress } from '../src/lib/reading-progress';

const base = { viewportHeight: 800, articleTop: 400, articleHeight: 4800 };

describe('readingProgress', () => {
  it('0 trước khi đầu bài chạm mép trên', () => {
    expect(readingProgress({ ...base, scrollY: 0 })).toBe(0);
    expect(readingProgress({ ...base, scrollY: 400 })).toBe(0);
  });
  it('tỉ lệ tuyến tính, đọc nửa bài = 0,5', () => {
    expect(readingProgress({ ...base, scrollY: 400 + 2000 })).toBe(0.5);
  });
  it('1 khi cuối bài chạm mép dưới và không vượt quá 1', () => {
    expect(readingProgress({ ...base, scrollY: 400 + 4000 })).toBe(1);
    expect(readingProgress({ ...base, scrollY: 9999 })).toBe(1);
  });
  it('bài lọt trong một màn hình hoặc viewport không hợp lệ → null', () => {
    expect(readingProgress({ ...base, articleHeight: 700, scrollY: 0 })).toBeNull();
    expect(readingProgress({ ...base, viewportHeight: 0, scrollY: 0 })).toBeNull();
  });
});

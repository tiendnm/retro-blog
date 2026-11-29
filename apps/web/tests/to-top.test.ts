import { describe, expect, it } from 'vitest';
import { shouldShowToTop } from '../src/lib/to-top';

describe('shouldShowToTop', () => {
  it('ẩn ở đầu trang, hiện khi đã cuộn qua ~1,2 màn hình', () => {
    expect(shouldShowToTop(0, 800)).toBe(false);
    expect(shouldShowToTop(960, 800)).toBe(false);
    expect(shouldShowToTop(961, 800)).toBe(true);
    expect(shouldShowToTop(5000, 800)).toBe(true);
  });
  it('chiều cao viewport không hợp lệ → ẩn', () => {
    expect(shouldShowToTop(5000, 0)).toBe(false);
  });
});

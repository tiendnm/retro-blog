import { describe, expect, it } from 'vitest';
import { activeIndex } from '../src/scripts/toc-spy';

describe('activeIndex', () => {
  it('chưa cuộn tới tiêu đề nào → -1', () => {
    expect(activeIndex([300, 900], 120)).toBe(-1);
  });
  it('lấy tiêu đề cuối đã qua mép trên', () => {
    expect(activeIndex([-500, -20, 400], 120)).toBe(1);
    expect(activeIndex([-900, -500, 100], 120)).toBe(2);
  });
  it('tiêu đề không tìm thấy (Infinity) không được chọn', () => {
    expect(activeIndex([-10, Number.POSITIVE_INFINITY], 120)).toBe(0);
  });
});

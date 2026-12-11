import { describe, expect, it } from 'vitest';
import {
  MIN_ATTRIBUTION_CHARS,
  attributionHtml,
  attributionText,
  shouldAttribute,
} from '../src/lib/copy-attribution';

const long = 'Mình mua con 486 này ở một tiệm đồ cũ. '.repeat(6);

describe('copy-attribution', () => {
  it('chép ngắn (mã chip, lệnh) → giữ nguyên', () => {
    expect(shouldAttribute({ text: 'AM5x86-P75' })).toBe(false);
    expect(shouldAttribute({ text: 'DEVICE=C:\\DOS\\HIMEM.SYS' })).toBe(false);
  });

  it('chép đoạn đủ dài → nối nguồn; khoảng trắng không được tính', () => {
    expect(shouldAttribute({ text: long })).toBe(true);
    expect(shouldAttribute({ text: `${'a '.repeat(MIN_ATTRIBUTION_CHARS - 1)}` })).toBe(false);
    expect(shouldAttribute({ text: 'a'.repeat(MIN_ATTRIBUTION_CHARS) })).toBe(true);
  });

  it('chép trong khối mã → giữ nguyên dù dài', () => {
    expect(shouldAttribute({ text: long, inCode: true })).toBe(false);
  });

  it('văn bản: thêm dòng Nguồn sau một dòng trống', () => {
    expect(attributionText('Đoạn văn.\n', 'Dàn 486', 'https://retro.tiendnm.com/posts/x')).toBe(
      'Đoạn văn.\n\nNguồn: Dàn 486 — https://retro.tiendnm.com/posts/x',
    );
  });

  it('HTML: thêm đoạn Nguồn có link, escape tên bài', () => {
    expect(attributionHtml('<p>x</p>', 'A <b> & "c"', 'https://e.vn/p?a=1&b=2')).toBe(
      '<p>x</p><p>Nguồn: <a href="https://e.vn/p?a=1&#38;b=2">A &#60;b&#62; &#38; &#34;c&#34;</a></p>',
    );
  });
});

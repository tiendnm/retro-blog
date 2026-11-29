import { describe, expect, it } from 'vitest';
import { firstBodyImage, toOgImage } from '../src/lib/og-image';

const ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

describe('toOgImage', () => {
  it('asset Directus → bản cắt 1200×630 JPEG kèm kích thước', () => {
    const r = toOgImage(`https://cms.example.com/assets/${ID}`);
    expect(r).toEqual({
      url: `https://cms.example.com/assets/${ID}?width=1200&height=630&fit=cover&quality=80&format=jpg`,
      width: 1200,
      height: 630,
    });
  });

  it('bỏ query/đuôi cũ của URL asset (không nối đôi tham số)', () => {
    expect(toOgImage(`https://cms.example.com/assets/${ID}.jpg?width=4000&height=3000`).url).toBe(
      `https://cms.example.com/assets/${ID}?width=1200&height=630&fit=cover&quality=80&format=jpg`,
    );
  });

  it('ảnh tĩnh không phải asset → giữ nguyên, không khai kích thước', () => {
    expect(toOgImage('/og-default.png')).toEqual({ url: '/og-default.png' });
  });
});

describe('firstBodyImage', () => {
  it('lấy ảnh asset đầu tiên trong thân bài, bỏ query', () => {
    const html = `<p>x</p><img alt="" src="https://cms.example.com/assets/${ID}?width=640&amp;quality=80" srcset="a 1w"><img src="https://cms.example.com/assets/11111111-1111-4111-8111-111111111111">`;
    expect(firstBodyImage(html)).toBe(`https://cms.example.com/assets/${ID}`);
  });

  it('không có ảnh asset / body rỗng → null', () => {
    expect(firstBodyImage('<p>chỉ chữ</p><img src="https://x.test/a.png">')).toBeNull();
    expect(firstBodyImage(null)).toBeNull();
  });
});

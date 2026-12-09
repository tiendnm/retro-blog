import { describe, expect, it } from 'vitest';
import { buildToc, nestToc, slugifyHeading } from '../src/lib/toc';

describe('slugifyHeading', () => {
  it('bỏ dấu tiếng Việt, đ→d, gạch nối', () => {
    expect(slugifyHeading('Cài đặt Windows 98SE & driver')).toBe('cai-dat-windows-98se-driver');
    expect(slugifyHeading('  !!!  ')).toBe('');
  });
});

describe('buildToc', () => {
  it('gắn id cho h2/h3, bỏ qua h4, giữ nguyên nội dung khác', () => {
    const html = '<p>x</p><h2>Phần cứng</h2><h3>Bo mạch chủ</h3><h4>Chi tiết</h4><h2>Phần mềm</h2>';
    const { html: out, items } = buildToc(html);
    expect(items).toEqual([
      { id: 'phan-cung', text: 'Phần cứng', level: 2 },
      { id: 'bo-mach-chu', text: 'Bo mạch chủ', level: 3 },
      { id: 'phan-mem', text: 'Phần mềm', level: 2 },
    ]);
    expect(out).toContain('<h2 id="phan-cung">Phần cứng</h2>');
    expect(out).toContain('<h4>Chi tiết</h4>');
  });

  it('tiêu đề trùng → thêm -2, -3; không đụng id có sẵn', () => {
    const { html, items } = buildToc(
      '<h2 id="a">Kết quả</h2><h2>Kết quả</h2><h2>Kết quả</h2><h2>A</h2>',
    );
    expect(items.map((i) => i.id)).toEqual(['a', 'ket-qua', 'ket-qua-2', 'a-2']);
    expect(html.match(/id="a"/g)).toHaveLength(1);
  });

  it('lấy chữ thuần từ heading có thẻ con/entity; bỏ heading rỗng', () => {
    const { items } = buildToc('<h2>Tom &amp; <em>Jerry</em></h2><h3> </h3><h2>&#272;ầu</h2>');
    expect(items).toEqual([
      { id: 'tom-jerry', text: 'Tom & Jerry', level: 2 },
      { id: 'dau', text: 'Đầu', level: 2 },
    ]);
  });

  it('không có heading → html nguyên vẹn, items rỗng', () => {
    expect(buildToc('<p>chỉ chữ</p>')).toEqual({ html: '<p>chỉ chữ</p>', items: [] });
  });
});

describe('nestToc', () => {
  it('gom h3 vào h2 đứng trước; h3 trước mọi h2 thành mục chính', () => {
    const items = [
      { id: 'a', text: 'A', level: 3 as const },
      { id: 'b', text: 'B', level: 2 as const },
      { id: 'b1', text: 'B1', level: 3 as const },
      { id: 'b2', text: 'B2', level: 3 as const },
      { id: 'c', text: 'C', level: 2 as const },
    ];
    expect(nestToc(items)).toEqual([
      { id: 'a', text: 'A', level: 3, children: [] },
      {
        id: 'b',
        text: 'B',
        level: 2,
        children: [
          { id: 'b1', text: 'B1', level: 3 },
          { id: 'b2', text: 'B2', level: 3 },
        ],
      },
      { id: 'c', text: 'C', level: 2, children: [] },
    ]);
  });
});

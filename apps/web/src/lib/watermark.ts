// Watermark ảnh trong thân bài (thuần, không I/O → test được).
// Chữ "retro.tiendnm.com" vẽ bằng font pixel 7 dòng tự định nghĩa, xuất thành path SVG (ô vuông) — không phụ thuộc font
// hệ thống (ảnh node:alpine không có font nào; librsvg sẽ vẽ ô trống). Lớp SVG này được sharp đè lên góc phải-dưới
// của từng bản ảnh lúc build (watermark-build.ts). Ảnh gốc trong Directus KHÔNG bị đụng tới.
import { BODY_IMG_WIDTHS } from './rewrite-assets';

export const WATERMARK_TEXT = 'retro.tiendnm.com';

/**
 * Phiên bản thiết kế watermark: đổi chữ/độ mờ/vị trí thì TĂNG số này → tên file đổi (cache trình duyệt/Cloudflare và
 * cache build đều tự bỏ bản cũ, vì /_astro/* được phục vụ immutable 1 năm).
 */
export const WATERMARK_VERSION = 1;

/** Các cỡ sinh sẵn: đúng các cỡ srcset thân bài + 1 cỡ lớn cho lightbox. */
export const FULL_WIDTH = 2000;
export const WATERMARK_WIDTHS: readonly number[] = [...BODY_IMG_WIDTHS, FULL_WIDTH];

// Font pixel 7 dòng (dòng 7 = chân chữ). '#' = điểm sáng. Chỉ cần đủ ký tự của WATERMARK_TEXT.
const GLYPHS: Record<string, string[]> = {
  r: ['.....', '.....', '#.##.', '##..#', '#....', '#....', '#....'],
  e: ['.....', '.....', '.###.', '#...#', '#####', '#....', '.###.'],
  t: ['.#...', '.#...', '###..', '.#...', '.#...', '.#..#', '..##.'],
  o: ['.....', '.....', '.###.', '#...#', '#...#', '#...#', '.###.'],
  i: ['.#.', '...', '##.', '.#.', '.#.', '.#.', '###'],
  n: ['.....', '.....', '#.##.', '##..#', '#...#', '#...#', '#...#'],
  d: ['....#', '....#', '.##.#', '#..##', '#...#', '#...#', '.####'],
  m: ['.....', '.....', '##.#.', '#.#.#', '#.#.#', '#...#', '#...#'],
  c: ['.....', '.....', '.###.', '#....', '#....', '#...#', '.###.'],
  '.': ['..', '..', '..', '..', '..', '##', '##'],
};
const GLYPH_ROWS = 7;
const LETTER_GAP = 1;

export interface PixelRun {
  x: number;
  y: number;
  w: number;
}

/** Trải chữ thành các đoạn ngang liền nhau (đơn vị: ô pixel). Ký tự không có trong font → bỏ qua. */
export function pixelRuns(text: string): { runs: PixelRun[]; cols: number; rows: number } {
  const runs: PixelRun[] = [];
  let cursor = 0;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (!g) continue;
    g.forEach((row, y) => {
      for (const m of row.matchAll(/#+/g))
        runs.push({ x: cursor + (m.index ?? 0), y, w: m[0].length });
    });
    cursor += g[0].length + LETTER_GAP;
  }
  return { runs, cols: Math.max(0, cursor - LETTER_GAP), rows: GLYPH_ROWS };
}

/** Cỡ một ô pixel (px) sao cho chữ rộng ~20% ảnh, tối thiểu 2px để còn đọc được trên ảnh nhỏ. */
export function cellSize(imageWidth: number, cols = pixelRuns(WATERMARK_TEXT).cols): number {
  return Math.max(2, Math.round((imageWidth * 0.2) / cols));
}

const runsPath = (runs: PixelRun[], cell: number, ox: number, oy: number) =>
  runs
    .map((r) => `M${ox + r.x * cell} ${oy + r.y * cell}h${r.w * cell}v${cell}h${-r.w * cell}z`)
    .join('');

/**
 * Lớp SVG cùng kích thước ảnh: chữ trắng mờ + bóng đen lệch 1 ô (đọc được cả trên nền sáng lẫn tối), góc phải-dưới.
 * Ảnh quá nhỏ (chữ không lọt) → SVG rỗng, ảnh giữ nguyên.
 */
export function watermarkSvg(width: number, height: number, text = WATERMARK_TEXT): string {
  const { runs, cols, rows } = pixelRuns(text);
  const cell = cellSize(width, cols);
  const margin = cell * 4;
  const textW = cols * cell;
  const textH = rows * cell;
  const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`;
  if (textW + margin * 2 > width || textH + margin * 2 > height) return `${open}</svg>`;
  const ox = width - margin - textW - cell;
  const oy = height - margin - textH - cell;
  return (
    open +
    `<path d="${runsPath(runs, cell, ox + cell, oy + cell)}" fill="#000" fill-opacity="0.35"/>` +
    `<path d="${runsPath(runs, cell, ox, oy)}" fill="#fff" fill-opacity="0.6"/>` +
    '</svg>'
  );
}

/** Thư mục (trong dist) chứa ảnh đã đóng watermark — dưới /_astro/ để Caddy phục vụ immutable 1 năm. */
export const WATERMARK_DIR = '_astro/wm';

export const watermarkFileName = (id: string, width: number) =>
  `${id.toLowerCase()}-${width}.v${WATERMARK_VERSION}.webp`;

/** URL (tương đối gốc site) của một bản ảnh đã đóng watermark. */
export const watermarkUrl = (id: string, width: number) =>
  `/${WATERMARK_DIR}/${watermarkFileName(id, width)}`;

/** Tên file watermark được HTML tham chiếu (để bước cuối build chép đúng các file cần vào dist). */
export function referencedWatermarkFiles(html: string): string[] {
  const re = new RegExp(`/${WATERMARK_DIR}/([0-9a-f-]{36}-\\d+\\.v\\d+\\.webp)`, 'g');
  return [...new Set([...html.matchAll(re)].map((m) => m[1]))];
}

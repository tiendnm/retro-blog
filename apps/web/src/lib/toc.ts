// Mục lục bài viết: quét heading h2/h3 trong body (đã sanitize), gắn `id` cho heading chưa có và trả danh sách mục.
// Thuần chuỗi, chạy lúc build (SSG); không phụ thuộc Directus/DOM. Id sinh từ chữ tiếng Việt bỏ dấu, trùng thì thêm -2, -3…

export interface TocItem {
  id: string;
  text: string;
  /** 2 = h2 (mục chính), 3 = h3 (mục con). */
  level: 2 | 3;
}

/** Cần ít nhất ngần này heading mới đáng hiện mục lục (bài ngắn thì thừa). */
export const MIN_TOC_ITEMS = 3;

const HEADING = /<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;
const ID_ATTR = /\sid=(["'])([^"']*)\1/i;

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};
const decode = (s: string): string =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code =
        e[1].toLowerCase() === 'x' ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1));
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

const plainText = (inner: string): string =>
  decode(inner.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();

export function slugifyHeading(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildToc(html: string): { html: string; items: TocItem[] } {
  const items: TocItem[] = [];
  const used = new Set<string>();
  // Id đã có sẵn trong body (do Editor đặt) không được bị trùng.
  for (const m of html.matchAll(/\sid=(["'])([^"']*)\1/gi)) used.add(m[2]);

  const out = html.replace(HEADING, (whole, lvl: string, attrs: string, inner: string) => {
    const text = plainText(inner);
    if (!text) return whole;
    const existing = ID_ATTR.exec(attrs)?.[2];
    let id = existing;
    if (!id) {
      const base = slugifyHeading(text) || 'muc';
      id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
    }
    items.push({ id, text, level: Number(lvl) as 2 | 3 });
    return existing ? whole : `<h${lvl}${attrs} id="${id}">${inner}</h${lvl}>`;
  });
  return { html: out, items };
}

export interface TocNode extends TocItem {
  children: TocItem[];
}

// Gom h3 vào h2 đứng trước để render danh sách lồng nhau, tránh số mục chính bị nhảy
// (h3 không còn bị đếm trong <ol>). h3 đứng trước mọi h2 thì thành mục chính.
export function nestToc(items: TocItem[]): TocNode[] {
  const out: TocNode[] = [];
  for (const item of items) {
    const parent = out[out.length - 1];
    if (item.level === 3 && parent) parent.children.push(item);
    else out.push({ ...item, children: [] });
  }
  return out;
}

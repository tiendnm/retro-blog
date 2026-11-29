// Ảnh chia sẻ (og:image / twitter:image). Facebook, Zalo… cắt/giới hạn ảnh theo tỉ lệ 1.91:1 và chậm hoặc bỏ qua ảnh quá nặng,
// nên ảnh asset Directus được cắt sẵn 1200×630 JPEG (Directus transform: width/height/fit=cover) thay vì trỏ vào file gốc ~4000×3000.
// Không phải asset Directus (ảnh tĩnh /og-default.png…) → giữ nguyên, đã đúng 1200×630.

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const ASSET =
  /\/assets\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\.\w+)?(?:\?[^"'#\s]*)?$/i;
const BODY_IMG_ASSET =
  /<img\b[^>]*?\bsrc=(["'])([^"']*?\/assets\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\.\w+)?(?:\?[^"']*)?\1/i;

export interface OgImage {
  url: string;
  /** Có khi biết chắc kích thước (ảnh đã được cắt 1200×630). */
  width?: number;
  height?: number;
}

/** URL ảnh chia sẻ: asset Directus → bản cắt 1200×630 JPEG; còn lại giữ nguyên. */
export function toOgImage(url: string): OgImage {
  const id = ASSET.exec(url)?.[1];
  if (!id) return { url };
  const base = url.slice(0, url.search(/\/assets\//) + '/assets/'.length) + id;
  return {
    url: `${base}?width=${OG_WIDTH}&height=${OG_HEIGHT}&fit=cover&quality=80&format=jpg`,
    width: OG_WIDTH,
    height: OG_HEIGHT,
  };
}

/** Ảnh asset Directus đầu tiên trong thân bài (URL gốc, không query) — dự phòng khi bài không có ảnh bìa. */
export function firstBodyImage(bodyHtml: string | null | undefined): string | null {
  return bodyHtml ? (BODY_IMG_ASSET.exec(bodyHtml)?.[2] ?? null) : null;
}

// Endpoint sitemap.xml (Sprint 5 Phase 2) — TỰ VIẾT, không thêm dependency.
// Chính sách (Decision Log [S5-P0], siết lại để dồn crawl budget): CHỈ trang chủ + mọi bài published
//   + chuyên mục có ≥ MIN_INDEXABLE_CATEGORY_POSTS bài (lib/indexing.ts).
// LOẠI thẻ, lưu trữ, tác giả, /categories, chuyên mục ít bài và phân trang: các trang này vẫn truy cập được nhưng gắn
//   `noindex,follow` (Base.astro) — KHÔNG chặn trong robots.txt để bot còn đọc được thẻ noindex.
// `<lastmod>`: bài = date_updated (rơi về published_at nếu chưa sửa lần nào); trang chủ = lastmod mới nhất. Chuyên mục không gắn lastmod.
// Nguồn URL: thin client sẵn có (KHÔNG đổi hợp đồng). Địa chỉ tuyệt đối lấy từ `site` (= PUBLIC_SITE_URL).
// Song ngữ (ADR-0018): khi đã có bài tiếng Anh, thêm bản /en và xhtml:link hreflang cho mỗi cặp (cùng tập với <head>).
import type { APIRoute } from 'astro';
import {
  getPageTranslationsBySlug,
  getTranslationPairs,
  hasPublishedContent,
  listCategoryInfos,
  listPageLinks,
  listPostSitemapEntries,
} from '../lib/directus';
import { HTML_LANG, LOCALES, type Locale, localizePath } from '../lib/i18n';
import { isCategoryIndexable } from '../lib/indexing';
import { buildSitemapXml, type SitemapEntry } from '../lib/sitemap';
import type { PostTranslation } from '../lib/types';

export const GET: APIRoute = async ({ site }) => {
  const base = (site?.href ?? 'http://localhost:4321/').replace(/\/$/, '');
  const locales: Locale[] = (await hasPublishedContent('en')) ? [...LOCALES] : ['vi'];
  const pairs: Map<string, PostTranslation> =
    locales.length > 1 ? await getTranslationPairs() : new Map();
  const pagePairs: Map<string, PostTranslation> =
    locales.length > 1 ? await getPageTranslationsBySlug() : new Map();
  const pairAlternates = (
    locale: Locale,
    self: string,
    tr: PostTranslation | undefined,
    otherPath: string | null,
  ) => {
    if (!tr || !otherPath) return undefined;
    const viPath = locale === 'vi' ? self : otherPath;
    return [
      { hreflang: HTML_LANG[locale], href: base + self },
      { hreflang: HTML_LANG[tr.language], href: base + otherPath },
      { hreflang: 'x-default', href: base + viPath },
    ];
  };
  const both = (path: string) =>
    locales.length > 1
      ? [
          ...LOCALES.map((l) => ({ hreflang: HTML_LANG[l], href: base + localizePath(path, l) })),
          { hreflang: 'x-default', href: base + path },
        ]
      : undefined;

  const entries: SitemapEntry[] = [];
  for (const locale of locales) {
    const [posts, categories, pages] = await Promise.all([
      listPostSitemapEntries(locale),
      listCategoryInfos(locale),
      listPageLinks(locale),
    ]);
    // Danh sách đã sắp mới nhất trước → bài đầu có ngày là bài mới nhất.
    const lastmodOf = (p: (typeof posts)[number]) => p.updatedAt ?? p.publishedAt;
    const newest = posts.map(lastmodOf).filter(Boolean).sort().at(-1) ?? null;
    const loc = (path: string) => base + localizePath(path, locale);

    entries.push({ loc: loc('/'), lastmod: newest, alternates: both('/') });
    for (const p of posts) {
      const self = localizePath(`/posts/${p.slug}`, locale);
      const tr = pairs.get(p.id);
      const other = tr ? localizePath(`/posts/${tr.slug}`, tr.language) : null;
      const viPath = locale === 'vi' ? self : other;
      entries.push({
        loc: base + self,
        lastmod: lastmodOf(p),
        alternates:
          tr && other && viPath
            ? [
                { hreflang: HTML_LANG[locale], href: base + self },
                { hreflang: HTML_LANG[tr.language], href: base + other },
                { hreflang: 'x-default', href: base + viPath },
              ]
            : undefined,
      });
    }
    for (const c of categories.filter((x) => isCategoryIndexable(x.count))) {
      entries.push({ loc: loc(`/category/${c.slug}`), alternates: both(`/category/${c.slug}`) });
    }
    for (const p of pages) {
      const tr = pagePairs.get(`${locale}:${p.slug}`);
      const self = localizePath(`/${p.slug}`, locale);
      entries.push({
        loc: base + self,
        alternates: pairAlternates(
          locale,
          self,
          tr,
          tr ? localizePath(`/${tr.slug}`, tr.language) : null,
        ),
      });
    }
  }

  return new Response(buildSitemapXml(entries), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};

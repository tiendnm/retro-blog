// getStaticPaths dùng chung cho route tiếng Việt (src/pages/…) và tiếng Anh (src/pages/en/…) — ADR-0018.
// Mỗi hàm nhận ngôn ngữ và trả đúng danh sách route của ngôn ngữ đó; trang chỉ gọi lại (không lặp logic).
import {
  getAllAuthorSlugs,
  getAllCategorySlugs,
  getAllPublishedPostSlugs,
  getAllTagSlugs,
  getArchiveMonths,
  getAuthorBySlug,
  getCategoryBySlug,
  getPostSlugRedirects,
  getTagBySlug,
  listPageLinks,
  listPostsByAuthor,
  listPostsByCategory,
  listPostsByTag,
  listPublishedPosts,
} from './directus';
import type { Locale } from './locale';

const pageCount = (total: number, pageSize: number) => Math.max(1, Math.ceil(total / pageSize));

/** /page/N (N ≥ 2) của danh sách bài mới nhất. */
export async function latestPagePaths(locale: Locale) {
  const { pageInfo } = await listPublishedPosts({ page: 1, locale });
  const totalPages = pageCount(pageInfo.total, pageInfo.pageSize);
  const paths = [];
  for (let p = 2; p <= totalPages; p++) {
    const { items } = await listPublishedPosts({ page: p, locale });
    paths.push({ params: { page: String(p) }, props: { items, currentPage: p, totalPages } });
  }
  return paths;
}

export async function categoryPaths(_locale: Locale) {
  return (await getAllCategorySlugs()).map((slug) => ({ params: { slug } }));
}

export async function categoryPagePaths(locale: Locale) {
  const paths = [];
  for (const slug of await getAllCategorySlugs()) {
    const { pageInfo } = await listPostsByCategory(slug, { page: 1, locale });
    const totalPages = pageCount(pageInfo.total, pageInfo.pageSize);
    if (totalPages < 2) continue;
    const category = await getCategoryBySlug(slug, locale);
    for (let p = 2; p <= totalPages; p++) {
      const { items } = await listPostsByCategory(slug, { page: p, locale });
      paths.push({
        params: { slug, page: String(p) },
        props: { items, currentPage: p, totalPages, categoryName: category?.name ?? slug },
      });
    }
  }
  return paths;
}

export async function tagPaths(locale: Locale) {
  return (await getAllTagSlugs(locale)).map((slug) => ({ params: { slug } }));
}

export async function tagPagePaths(locale: Locale) {
  const paths = [];
  for (const slug of await getAllTagSlugs(locale)) {
    const { pageInfo } = await listPostsByTag(slug, { page: 1, locale });
    const totalPages = pageCount(pageInfo.total, pageInfo.pageSize);
    if (totalPages < 2) continue;
    const tag = await getTagBySlug(slug, locale);
    for (let p = 2; p <= totalPages; p++) {
      const { items } = await listPostsByTag(slug, { page: p, locale });
      paths.push({
        params: { slug, page: String(p) },
        props: { items, currentPage: p, totalPages, tagName: tag?.name ?? slug },
      });
    }
  }
  return paths;
}

export async function authorPaths(locale: Locale) {
  return (await getAllAuthorSlugs(locale)).map((slug) => ({ params: { slug } }));
}

export async function authorPagePaths(locale: Locale) {
  const paths = [];
  for (const slug of await getAllAuthorSlugs(locale)) {
    const { pageInfo } = await listPostsByAuthor(slug, { page: 1, locale });
    const totalPages = pageCount(pageInfo.total, pageInfo.pageSize);
    if (totalPages < 2) continue;
    const author = await getAuthorBySlug(slug);
    for (let p = 2; p <= totalPages; p++) {
      const { items } = await listPostsByAuthor(slug, { page: p, locale });
      paths.push({
        params: { slug, page: String(p) },
        props: { items, currentPage: p, totalPages, authorName: author?.name ?? slug },
      });
    }
  }
  return paths;
}

export async function archiveMonthPaths(locale: Locale) {
  return (await getArchiveMonths(locale)).map((m) => ({
    params: { year: String(m.year), month: String(m.month).padStart(2, '0') },
    props: { year: m.year, month: m.month },
  }));
}

/** Bài đã xuất bản + trang chuyển hướng từ slug cũ (previous_slugs). */
export async function postPaths(locale: Locale) {
  const [slugs, redirects] = await Promise.all([
    getAllPublishedPostSlugs(locale),
    getPostSlugRedirects(locale),
  ]);
  return [
    ...slugs.map((slug) => ({ params: { slug }, props: { redirectTo: null as string | null } })),
    ...redirects.map((r) => ({
      params: { slug: r.from },
      props: { redirectTo: r.to as string | null },
    })),
  ];
}

export async function cmsPagePaths(locale: Locale) {
  return (await listPageLinks(locale)).map(({ slug }) => ({ params: { slug } }));
}

// /category/<slug>/rss.xml — feed riêng của chuyên mục, cùng cách dựng với /rss.xml. /en dùng lại GET này (ADR-0018).
import type { APIRoute } from 'astro';
import {
  getCategoryBySlug,
  getPostBySlug,
  getSiteSettings,
  listPostsByCategory,
} from '../../../lib/directus';
import { localeFromPath, ui } from '../../../lib/i18n';
import { buildRss } from '../../../lib/rss';
import { categoryPaths } from '../../../lib/static-paths';
import type { PostDetail } from '../../../lib/types';

export const getStaticPaths = () => categoryPaths('vi');

export const GET: APIRoute = async ({ site, url, params }) => {
  const base = (site?.href ?? 'http://localhost:4321/').replace(/\/$/, '');
  const locale = localeFromPath(url.pathname);
  const slug = String(params.slug);
  const [settings, category, { items }] = await Promise.all([
    getSiteSettings(locale),
    getCategoryBySlug(slug, locale),
    listPostsByCategory(slug, { pageSize: 20, locale }),
  ]);
  if (!category) throw new Error(`Không tìm thấy chuyên mục: ${slug}`);
  const posts: PostDetail[] = [];
  for (const item of items) {
    const post = await getPostBySlug(item.slug, locale);
    if (post) posts.push(post);
  }
  const feed = {
    base,
    locale,
    name: `${category.name} — ${settings.siteName}`,
    description: ui(locale).categoryDesc(category.name, settings.siteName),
    pagePath: `/category/${slug}`,
    feedPath: `/category/${slug}/rss.xml`,
  };
  return new Response(buildRss(feed, posts), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};

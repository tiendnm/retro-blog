// Endpoint /rss.xml — RSS 2.0, 20 bài mới nhất, đủ nội dung. Cùng cách dựng với sitemap/robots:
// địa chỉ tuyệt đối lấy từ `site` (= PUBLIC_SITE_URL), dữ liệu qua thin client (không đổi hợp đồng).
import type { APIRoute } from 'astro';
import { getPostBySlug, getSiteSettings, listPublishedPosts } from '../lib/directus';
import { localeFromPath } from '../lib/i18n';
import { buildRss } from '../lib/rss';
import type { PostDetail } from '../lib/types';

const FEED_SIZE = 20;

// Dùng chung cho /en/rss.xml (re-export): ngôn ngữ lấy từ đường dẫn của endpoint (ADR-0018).
export const GET: APIRoute = async ({ site, url }) => {
  const base = (site?.href ?? 'http://localhost:4321/').replace(/\/$/, '');
  const locale = localeFromPath(url.pathname);
  const [settings, { items }] = await Promise.all([
    getSiteSettings(locale),
    listPublishedPosts({ pageSize: FEED_SIZE, locale }),
  ]);
  // Danh sách chỉ có tóm tắt → lấy chi tiết từng bài để có body (tuần tự: build trên máy yếu, 20 request nhỏ).
  const posts: PostDetail[] = [];
  for (const item of items) {
    const post = await getPostBySlug(item.slug, locale);
    if (post) posts.push(post);
  }

  return new Response(
    buildRss({ base, name: settings.siteName, description: settings.description, locale }, posts),
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } },
  );
};

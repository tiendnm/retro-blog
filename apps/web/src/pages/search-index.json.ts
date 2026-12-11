// Chỉ mục tìm kiếm tĩnh /search-index.json — dựng lúc build, trình duyệt tải ở lần tìm đầu tiên (xem scripts/search.ts).
// Chỉ chứa bài đã xuất bản (Public role). Không đưa vào sitemap.
import type { APIRoute } from 'astro';
import { listSearchDocs } from '../lib/directus';
import { localeFromPath } from '../lib/i18n';
import { buildSearchIndex } from '../lib/search-index';

// Dùng chung cho /en/search-index.json (re-export): ngôn ngữ lấy từ đường dẫn của endpoint (ADR-0018).
export const GET: APIRoute = async ({ url }) => {
  const locale = localeFromPath(url.pathname);
  return new Response(JSON.stringify(buildSearchIndex(await listSearchDocs(locale), locale)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};

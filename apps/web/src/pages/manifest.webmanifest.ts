// Web App Manifest — cho phép "Thêm vào màn hình chính" và cho trình duyệt biết tên/biểu tượng/màu của site.
// Tên lấy từ site_settings (đổi trong CMS là cập nhật sau lần rebuild). Màu khớp theme mặc định (Platinum, global.css :root).
import type { APIRoute } from 'astro';
import { getSiteSettings } from '../lib/directus';

/** Tên ngắn dưới biểu tượng (~12 ký tự): tên dài thì lấy phần đầu trước dấu phân cách ("A - B" → "A"), không cắt giữa chữ. */
function shortName(name: string): string {
  if (name.length <= 12) return name;
  const first = name.split(/\s+[-–—|:]\s+/)[0].trim();
  return first.length > 0 && first.length <= 12 ? first : `${name.slice(0, 11).trimEnd()}…`;
}

export const GET: APIRoute = async () => {
  const { siteName, description } = await getSiteSettings();
  const manifest = {
    name: siteName,
    short_name: shortName(siteName),
    description,
    lang: 'vi',
    start_url: '/',
    scope: '/',
    display: 'browser',
    background_color: '#c0c0c0',
    theme_color: '#c0c0c0',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};

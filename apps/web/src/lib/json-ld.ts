// JSON-LD BlogPosting của trang bài viết (tách ra từ posts/[slug].astro để test được; hành vi giữ nguyên).
// Chỉ dùng field DTO sẵn có, không đổi kiến trúc (R3).
import { CONTENT_LICENSE } from './license';
import { DEFAULT_LOCALE, HTML_LANG, type Locale, localizePath } from './locale';
import type { PostDetail } from './types';

export interface JsonLdContext {
  /** Astro.site — có thể undefined khi chưa cấu hình PUBLIC_SITE_URL. */
  site: URL | undefined;
  siteName: string;
  /** Ảnh dự phòng khi bài không có cover (đã tuyệt đối hoá). */
  imageAbs: string;
  pageUrl: string;
  /** URL tuyệt đối của bản dịch (ADR-0018) — `workTranslation` (bài gốc) / `translationOfWork` (bản dịch). */
  translationUrl?: string | null;
}

export function buildPostJsonLd(
  post: PostDetail,
  { site, siteName, imageAbs, pageUrl, translationUrl }: JsonLdContext,
) {
  const lang = post.language ?? DEFAULT_LOCALE;
  const translationLink = translationUrl
    ? lang === DEFAULT_LOCALE
      ? { workTranslation: { '@type': 'BlogPosting', '@id': translationUrl } }
      : { translationOfWork: { '@type': 'BlogPosting', '@id': translationUrl } }
    : {};
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    inLanguage: HTML_LANG[lang],
    ...(post.excerpt ? { description: post.excerpt } : {}),
    ...(post.publishedAt
      ? { datePublished: post.publishedAt, dateModified: post.updatedAt ?? post.publishedAt }
      : {}),
    author: {
      '@type': 'Person',
      name: post.author.name,
      ...(site && post.author.slug
        ? { url: new URL(localizePath(`/author/${post.author.slug}`, lang), site).href }
        : {}),
    },
    ...(post.category ? { articleSection: post.category.name } : {}),
    ...(post.tags.length ? { keywords: post.tags.map((t) => t.name).join(', ') } : {}),
    image: imageAbs,
    mainEntityOfPage: pageUrl,
    publisher: { '@type': 'Organization', name: siteName },
    license: CONTENT_LICENSE.url,
    ...translationLink,
  };
}

/** JSON-LD WebSite — trang chủ, giúp Google hiểu tên site. */
export function buildWebSiteJsonLd(
  siteName: string,
  siteUrl: string,
  description?: string | null,
  locale: Locale = DEFAULT_LOCALE,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: siteUrl,
    inLanguage: HTML_LANG[locale],
    ...(description ? { description } : {}),
  };
}

export interface Crumb {
  name: string;
  /** URL tuyệt đối. */
  url: string;
}

/** JSON-LD BreadcrumbList — vị trí đánh số từ 1 theo thứ tự truyền vào. */
export function buildBreadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };
}

/** Escape '<' để chuỗi JSON không thể phá vỡ ngữ cảnh <script> (nội dung tin cậy, vẫn hardening). */
export const serializeJsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, '\\u003c');

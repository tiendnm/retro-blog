// ============================================================================
// Thin fetch client — TẦNG API DUY NHẤT được phép gọi Directus.
// Page/component KHÔNG gọi Directus trực tiếp; chỉ import các hàm ở đây và
// nhận về DTO ([types.ts] / hợp đồng 03d). Không nhúng secret.
//
// - Fetch server-side qua DIRECTUS_INTERNAL_URL, KHÔNG gửi token ⇒ vai Public
//   (ngoại lệ DUY NHẤT: máy chủ xem trước đặt DIRECTUS_PREVIEW_TOKEN ⇒ vai Preview, chỉ đọc, thấy cả bài nháp).
//   ⇒ Directus tự áp Public permission: chỉ posts đã publish & đã tới giờ,
//     và CHỈ field trong allowlist (05-cms §2). Bảo mật nằm ở tầng permission.
// - Field yêu cầu ở dưới PHẢI là tập con của Public allowlist, nếu không
//   Directus trả FORBIDDEN.
// Hiện thực cho hợp đồng [docs/03d-api-contract.md §2]. Chi tiết: [06-api.md].
// ============================================================================
import type {
  AuthorDetail,
  AuthorProfile,
  AuthorSummary,
  CategoryInfo,
  CategoryRef,
  MediaRef,
  PageDetail,
  PageLink,
  PostDetail,
  PostListResult,
  PostSummary,
  SiteSettings,
  TagRef,
} from './types';
import { type ArchiveMonth, groupByMonth, monthRange } from './archive';
import {
  type AssetSize,
  assetIdsNeedingSize,
  bodyImageAssetIds,
  optimizeBodyImages,
  rewriteAssetUrls,
} from './rewrite-assets';
import type { SearchDoc } from './search-index';
import { sanitizeBody } from './sanitize-body';
import { FULL_WIDTH, watermarkUrl } from './watermark';
import { ensureWatermarked, watermarkEnabled } from './watermark-build';

// URL container→Directus (server-side). Không token ⇒ Public role.
const INTERNAL_URL = process.env.DIRECTUS_INTERNAL_URL ?? 'http://directus:8055';
// URL công khai để BROWSER tải asset (ảnh) — nhúng vào HTML lúc render.
const PUBLIC_URL = process.env.PUBLIC_DIRECTUS_URL ?? 'http://localhost:8055';

// Token chỉ-đọc của vai Preview — CHỈ đặt ở máy chủ xem trước bản nháp (preview/, docs/05 §4). Site công khai (SSG) không
// có biến này nên vẫn gọi Directus với vai Public. Không bao giờ nhúng vào HTML.
// Chỉ có hiệu lực khi PREVIEW_SERVER=1 (Dockerfile.preview đặt): token lọt vào môi trường của một lần build SSG
// (vd chạy test trên máy có sẵn biến) cũng KHÔNG làm bài nháp lọt vào site công khai.
const PREVIEW_TOKEN =
  process.env.PREVIEW_SERVER === '1'
    ? process.env.DIRECTUS_PREVIEW_TOKEN?.trim() || undefined
    : undefined;

// Giới hạn thời gian mỗi request: Directus treo thì build lỗi rõ ràng thay vì treo vô hạn.
const REQUEST_TIMEOUT_MS = 15_000;

// HTTP 429 (Directus rate limit, mặc định 100 yêu cầu/10 giây theo IP): thử lại tối đa N lần, mỗi lần chờ ≤ MAX.
const RATE_LIMIT_MAX_RETRIES = 6;
const RATE_LIMIT_BASE_DELAY_MS = 2_000;
const RATE_LIMIT_MAX_DELAY_MS = 10_000;

const DEFAULT_PAGE_SIZE = 10; // 03d §4
const MAX_PAGE_SIZE = 50;

// Field allowlist gửi lên Directus — TẬP CON của Public permission (05-cms §2).
const SUMMARY_FIELDS =
  'id,title,slug,excerpt,published_at,author.name,author.slug,' +
  'category.name,category.slug,cover.id,cover.alt,tags.tags_id.name,tags.tags_id.slug';
const DETAIL_FIELDS =
  'id,title,slug,excerpt,body,published_at,date_updated,' +
  'author.name,author.slug,author.avatar.id,author.avatar.alt,' +
  'category.name,category.slug,cover.id,cover.alt,tags.tags_id.name,tags.tags_id.slug';

// ---- Hình dạng thô từ Directus (nội bộ module — KHÔNG rò ra UI) ----
interface RawFile {
  id?: string | null;
  alt?: string | null;
}
interface RawAuthor {
  name?: string | null;
  slug?: string | null;
  bio?: string | null;
  avatar?: RawFile | null;
}
interface RawCategory {
  name?: string | null;
  slug?: string | null;
  description?: string | null;
}
interface RawPost {
  tags?: { tags_id?: RawCategory | null }[] | null;
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  body?: string | null;
  published_at?: string | null;
  date_updated?: string | null;
  author?: RawAuthor | null;
  category?: RawCategory | null;
  cover?: RawFile | null;
}
interface DirectusList<T> {
  data: T;
  meta?: { filter_count?: number };
}

/** Lỗi theo mô hình 03d §5 (rút gọn cho consumer đọc-only). */
export class DirectusError extends Error {
  constructor(
    public code: 'not_found' | 'system',
    message: string,
  ) {
    super(message);
    this.name = 'DirectusError';
  }
}

/** Thời gian chờ trước lần thử lại sau HTTP 429: ưu tiên `Retry-After` (giây) của Directus, không thì tăng dần. */
function retryDelayMs(res: Response, attempt: number): number {
  const seconds = Number(res.headers.get('retry-after'));
  const ms =
    Number.isFinite(seconds) && seconds > 0
      ? seconds * 1000
      : RATE_LIMIT_BASE_DELAY_MS * (attempt + 1);
  return Math.min(ms, RATE_LIMIT_MAX_DELAY_MS);
}

async function directusGet<T>(path: string): Promise<DirectusList<T>> {
  let res: Response;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch(`${INTERNAL_URL}${path}`, {
        headers: PREVIEW_TOKEN
          ? { Accept: 'application/json', Authorization: `Bearer ${PREVIEW_TOKEN}` }
          : { Accept: 'application/json' },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (e) {
      throw new DirectusError('system', `Directus không truy cập được: ${(e as Error).message}`);
    }
    // Rate limit của Directus (RATE_LIMITER_*): build SSG gọi dày nên chờ rồi thử lại, hết lượt mới báo lỗi.
    if (res.status !== 429 || attempt >= RATE_LIMIT_MAX_RETRIES) break;
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs(res, attempt)));
  }
  if (!res.ok) {
    // 401/403/404 với vai Public ⇒ quy về not_found (không lộ sự tồn tại — 03d §5).
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      throw new DirectusError('not_found', `HTTP ${res.status} @ ${path}`);
    }
    throw new DirectusError('system', `HTTP ${res.status} @ ${path}`);
  }
  try {
    return (await res.json()) as DirectusList<T>;
  } catch {
    // Không đính kèm thông điệp gốc: nó chứa đầu thân phản hồi.
    throw new DirectusError('system', `Phản hồi không phải JSON hợp lệ @ ${path}`);
  }
}

// ---- Mapping Directus item → DTO ----
function toMedia(f?: RawFile | null): MediaRef | null {
  if (!f?.id) return null;
  return { url: `${PUBLIC_URL}/assets/${f.id}`, alt: f.alt ?? '' };
}
function toAuthorSummary(a?: RawAuthor | null): AuthorSummary {
  return { name: a?.name ?? '', slug: a?.slug ?? '' };
}
function toAuthorDetail(a?: RawAuthor | null): AuthorDetail {
  return { ...toAuthorSummary(a), avatar: toMedia(a?.avatar) };
}
function toCategory(c?: RawCategory | null): CategoryRef | null {
  if (!c?.slug) return null;
  return { name: c.name ?? '', slug: c.slug };
}
/** M2M posts_tags → TagRef[]; bỏ dòng nối mà tag không đọc được (Public chỉ thấy tag của bài đã xuất bản). */
function toTags(p: RawPost): TagRef[] {
  return (p.tags ?? []).map((t) => toCategory(t.tags_id)).filter((t): t is TagRef => t !== null);
}
function toSummary(p: RawPost): PostSummary {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt ?? null,
    cover: toMedia(p.cover),
    publishedAt: p.published_at ?? null,
    author: toAuthorSummary(p.author),
    category: toCategory(p.category),
    tags: toTags(p),
  };
}
// ---- Site settings (singleton) — ADR-0012 ----
interface RawSiteSettings {
  site_name?: string | null;
  description?: string | null;
  footer_text?: string | null;
  default_og_image?: RawFile | null;
}
const DEFAULT_SITE_NAME = 'Retro Blog';
const DEFAULT_DESCRIPTION =
  'Phần cứng, phần mềm, lập trình và những câu chuyện của máy tính thế hệ trước — build log, thử nghiệm và kiến thức nền tảng.';

/** Map + áp fallback: CMS chưa cấu hình / field trống → giá trị mặc định (không đổi hành vi cũ). */
function toSiteSettings(
  raw: RawSiteSettings | null | undefined,
  year = new Date().getFullYear(),
): SiteSettings {
  const siteName = raw?.site_name?.trim() || DEFAULT_SITE_NAME;
  const footer =
    raw?.footer_text?.trim() || `© {year} ${siteName} — nhật ký của những chiếc máy tính một thời.`;
  return {
    siteName,
    description: raw?.description?.trim() || DEFAULT_DESCRIPTION,
    footerText: footer.replaceAll('{year}', String(year)),
    defaultOgImage: toMedia(raw?.default_og_image),
  };
}

let siteSettingsCache: Promise<SiteSettings> | undefined;
/** Cấu hình site. Build (PROD) cache 1 lần/tiến trình; dev luôn đọc mới để sửa trong CMS thấy ngay. */
export function getSiteSettings(): Promise<SiteSettings> {
  if (import.meta.env.PROD && siteSettingsCache) return siteSettingsCache;
  const p = (async () => {
    try {
      const res = await directusGet<RawSiteSettings | RawSiteSettings[] | null>(
        '/items/site_settings?fields=site_name,description,footer_text,default_og_image.id,default_og_image.alt',
      );
      const raw = Array.isArray(res.data) ? res.data[0] : res.data;
      return toSiteSettings(raw);
    } catch (e) {
      // Chưa có quyền/bản ghi → mặc định; lỗi hệ thống vẫn nổi lên (giống các hàm khác).
      if (e instanceof DirectusError && e.code === 'not_found') return toSiteSettings(null);
      throw e;
    }
  })();
  if (import.meta.env.PROD) siteSettingsCache = p;
  return p;
}

/**
 * Kích thước thật của các file ảnh (Directus `/files`: width/height — Public được đọc, xem apply-permissions.sh) để điền
 * `width`/`height` cho ảnh chèn bằng preset (`?key=editor`, URL không mang kích thước) → trình duyệt giữ chỗ, hết xô lệch layout.
 * Thiếu quyền (not_found): trả map rỗng — ảnh vẫn hiển thị, chỉ không giữ chỗ. Lỗi hệ thống vẫn nổi lên như các hàm khác.
 */
async function fetchAssetSizes(ids: string[]): Promise<Map<string, AssetSize>> {
  const sizes = new Map<string, AssetSize>();
  if (!ids.length) return sizes;
  try {
    const { data } = await directusGet<
      { id: string; width?: number | null; height?: number | null }[]
    >(`/files?filter[id][_in]=${ids.join(',')}&fields=id,width,height&limit=-1`);
    for (const f of data) {
      if (f.width && f.height) sizes.set(f.id.toLowerCase(), { w: f.width, h: f.height });
    }
  } catch (e) {
    if (!(e instanceof DirectusError && e.code === 'not_found')) throw e;
  }
  return sizes;
}

// Tải file GỐC của một ảnh (vai Public, mạng nội bộ) để đóng watermark lúc build. Ảnh lớn → cho thời gian chờ dài hơn.
const ASSET_TIMEOUT_MS = 60_000;
async function fetchAssetOriginal(id: string): Promise<Uint8Array> {
  const res = await fetch(`${INTERNAL_URL}/assets/${encodeURIComponent(id)}`, {
    signal: AbortSignal.timeout(ASSET_TIMEOUT_MS),
  });
  if (!res.ok) throw new DirectusError('system', `Directus trả ${res.status} cho asset ${id}`);
  return new Uint8Array(await res.arrayBuffer());
}

/** Ảnh nào đã có bản đóng watermark (build production site công khai); còn lại giữ URL Directus. */
async function watermarkedIds(html: string): Promise<Set<string>> {
  const ok = new Set<string>();
  if (!watermarkEnabled(import.meta.env.PROD)) return ok;
  for (const id of bodyImageAssetIds(html)) {
    if (await ensureWatermarked(id, fetchAssetOriginal)) ok.add(id);
  }
  return ok;
}

async function renderBody(raw: string): Promise<string> {
  const html = rewriteAssetUrls(sanitizeBody(raw), PUBLIC_URL);
  const marked = await watermarkedIds(html);
  return optimizeBodyImages(html, await fetchAssetSizes(assetIdsNeedingSize(html)), {
    variantUrl: (id, w) => (marked.has(id) ? watermarkUrl(id, w) : null),
    fullWidth: FULL_WIDTH,
  });
}

async function toDetail(p: RawPost): Promise<PostDetail> {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt ?? null,
    body: p.body ? await renderBody(p.body) : null,
    publishedAt: p.published_at ?? null,
    updatedAt: p.date_updated ?? null,
    author: toAuthorDetail(p.author),
    category: toCategory(p.category),
    cover: toMedia(p.cover),
    tags: toTags(p),
  };
}

function clampPage(n?: number): number {
  return n && Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}
function clampPageSize(n?: number): number {
  if (!n || !Number.isFinite(n) || n < 1) return DEFAULT_PAGE_SIZE;
  return Math.min(Math.floor(n), MAX_PAGE_SIZE);
}

export interface ListParams {
  page?: number;
  pageSize?: number;
}

// ---- Thao tác hợp đồng (03d §2) ----

/** Liệt kê bài đã xuất bản (mới nhất trước). Public role tự lọc published. */
export async function listPublishedPosts(params: ListParams = {}): Promise<PostListResult> {
  const page = clampPage(params.page);
  const pageSize = clampPageSize(params.pageSize);
  const offset = (page - 1) * pageSize;
  const { data, meta } = await directusGet<RawPost[]>(
    `/items/posts?fields=${SUMMARY_FIELDS}&sort=-published_at&limit=${pageSize}&offset=${offset}&meta=filter_count`,
  );
  const total = meta?.filter_count ?? data.length;
  return {
    items: data.map(toSummary),
    pageInfo: { total, page, pageSize, hasMore: offset + data.length < total },
  };
}

/** Lấy bài theo slug. `null` nếu không tồn tại/chưa publish (không lộ draft). */
export async function getPostBySlug(slug: string): Promise<PostDetail | null> {
  try {
    const { data } = await directusGet<RawPost[]>(
      `/items/posts?filter[slug][_eq]=${encodeURIComponent(slug)}&fields=${DETAIL_FIELDS}&limit=1`,
    );
    return data.length ? await toDetail(data[0]) : null;
  } catch (e) {
    if (e instanceof DirectusError && e.code === 'not_found') return null;
    throw e;
  }
}

// ---- Trang tĩnh (collection pages: Giới thiệu, Liên hệ, Chính sách riêng tư…) ----
interface RawPage {
  title: string;
  slug: string;
  body?: string | null;
  description?: string | null;
  date_updated?: string | null;
}

/** Đường dẫn đã có của site — trang CMS trùng slug này sẽ không bao giờ hiện (route tĩnh thắng), nên bỏ khỏi chân trang/sitemap. */
export const RESERVED_PAGE_SLUGS = new Set([
  '404',
  'archive',
  'author',
  'categories',
  'category',
  'manifest.webmanifest',
  'page',
  'posts',
  'rss.xml',
  'robots.txt',
  'search',
  'search-index.json',
  'sitemap.xml',
  'tag',
]);

let pageLinksCache: Promise<PageLink[]> | undefined;
/** Trang đã xuất bản (Public tự lọc status), theo thứ tự `sort` rồi tiêu đề; trang chưa có `sort` xếp cuối. Lỗi quyền/chưa có collection → rỗng. */
export function listPageLinks(): Promise<PageLink[]> {
  if (import.meta.env.PROD && pageLinksCache) return pageLinksCache;
  const p = (async () => {
    try {
      const { data } = await directusGet<(RawPage & { sort?: number | null })[]>(
        '/items/pages?fields=title,slug,sort&limit=-1',
      );
      return data
        .filter((x) => x.slug && !RESERVED_PAGE_SLUGS.has(x.slug))
        .sort(
          (a, b) =>
            (a.sort ?? Number.MAX_SAFE_INTEGER) - (b.sort ?? Number.MAX_SAFE_INTEGER) ||
            a.title.localeCompare(b.title, 'vi'),
        )
        .map((x) => ({ title: x.title, slug: x.slug }));
    } catch (e) {
      if (e instanceof DirectusError && e.code === 'not_found') return [];
      throw e;
    }
  })();
  if (import.meta.env.PROD) pageLinksCache = p;
  return p;
}

/** Trang tĩnh theo slug; `null` nếu không có/chưa xuất bản. */
export async function getPageBySlug(slug: string): Promise<PageDetail | null> {
  if (RESERVED_PAGE_SLUGS.has(slug)) return null;
  try {
    const { data } = await directusGet<RawPage[]>(
      `/items/pages?filter[slug][_eq]=${encodeURIComponent(slug)}&fields=title,slug,body,description,date_updated&limit=1`,
    );
    const p = data[0];
    if (!p) return null;
    return {
      title: p.title,
      slug: p.slug,
      body: p.body ? await renderBody(p.body) : null,
      description: p.description?.trim() || null,
      updatedAt: p.date_updated ?? null,
    };
  } catch (e) {
    if (e instanceof DirectusError && e.code === 'not_found') return null;
    throw e;
  }
}

/** Liệt kê bài đã xuất bản trong một chuyên mục. */
export async function listPostsByCategory(
  categorySlug: string,
  params: ListParams = {},
): Promise<PostListResult> {
  const page = clampPage(params.page);
  const pageSize = clampPageSize(params.pageSize);
  const offset = (page - 1) * pageSize;
  const { data, meta } = await directusGet<RawPost[]>(
    `/items/posts?filter[category][slug][_eq]=${encodeURIComponent(categorySlug)}` +
      `&fields=${SUMMARY_FIELDS}&sort=-published_at&limit=${pageSize}&offset=${offset}&meta=filter_count`,
  );
  const total = meta?.filter_count ?? data.length;
  return {
    items: data.map(toSummary),
    pageInfo: { total, page, pageSize, hasMore: offset + data.length < total },
  };
}

/** Lấy thông tin chuyên mục theo slug (cho tiêu đề trang). `null` nếu không có. */
export async function getCategoryBySlug(slug: string): Promise<CategoryRef | null> {
  try {
    const { data } = await directusGet<RawCategory[]>(
      `/items/categories?filter[slug][_eq]=${encodeURIComponent(slug)}&fields=name,slug&limit=1`,
    );
    return data.length ? toCategory(data[0]) : null;
  } catch (e) {
    if (e instanceof DirectusError && e.code === 'not_found') return null;
    throw e;
  }
}

/** Liệt kê bài đã xuất bản gắn một thẻ (mới nhất trước). */
export async function listPostsByTag(
  tagSlug: string,
  params: ListParams = {},
): Promise<PostListResult> {
  const page = clampPage(params.page);
  const pageSize = clampPageSize(params.pageSize);
  const offset = (page - 1) * pageSize;
  const { data, meta } = await directusGet<RawPost[]>(
    `/items/posts?filter[tags][tags_id][slug][_eq]=${encodeURIComponent(tagSlug)}` +
      `&fields=${SUMMARY_FIELDS}&sort=-published_at&limit=${pageSize}&offset=${offset}&meta=filter_count`,
  );
  const total = meta?.filter_count ?? data.length;
  return {
    items: data.map(toSummary),
    pageInfo: { total, page, pageSize, hasMore: offset + data.length < total },
  };
}

/** Lấy thẻ theo slug (cho tiêu đề trang). `null` nếu không có / chưa gắn bài nào đã xuất bản. */
export async function getTagBySlug(slug: string): Promise<TagRef | null> {
  try {
    const { data } = await directusGet<RawCategory[]>(
      `/items/tags?filter[slug][_eq]=${encodeURIComponent(slug)}&fields=name,slug&limit=1`,
    );
    return data.length ? toCategory(data[0]) : null;
  } catch (e) {
    if (e instanceof DirectusError && e.code === 'not_found') return null;
    throw e;
  }
}

/** Liệt kê bài đã xuất bản của một tác giả (mới nhất trước). */
export async function listPostsByAuthor(
  authorSlug: string,
  params: ListParams = {},
): Promise<PostListResult> {
  const page = clampPage(params.page);
  const pageSize = clampPageSize(params.pageSize);
  const offset = (page - 1) * pageSize;
  const { data, meta } = await directusGet<RawPost[]>(
    `/items/posts?filter[author][slug][_eq]=${encodeURIComponent(authorSlug)}` +
      `&fields=${SUMMARY_FIELDS}&sort=-published_at&limit=${pageSize}&offset=${offset}&meta=filter_count`,
  );
  const total = meta?.filter_count ?? data.length;
  return {
    items: data.map(toSummary),
    pageInfo: { total, page, pageSize, hasMore: offset + data.length < total },
  };
}

/** Hồ sơ tác giả theo slug. `null` nếu không có. bio là văn bản thuần (không HTML). */
export async function getAuthorBySlug(slug: string): Promise<AuthorProfile | null> {
  try {
    const { data } = await directusGet<RawAuthor[]>(
      `/items/authors?filter[slug][_eq]=${encodeURIComponent(slug)}` +
        '&fields=name,slug,bio,avatar.id,avatar.alt&limit=1',
    );
    if (!data.length || !data[0].slug) return null;
    return { ...toAuthorDetail(data[0]), bio: data[0].bio?.trim() || null };
  } catch (e) {
    if (e instanceof DirectusError && e.code === 'not_found') return null;
    throw e;
  }
}

/** Danh sách chuyên mục (thanh chuyên mục). Build (PROD) cache 1 lần/tiến trình. */
let categoriesCache: Promise<CategoryRef[]> | undefined;
export function listCategories(): Promise<CategoryRef[]> {
  if (import.meta.env.PROD && categoriesCache) return categoriesCache;
  const p = directusGet<RawCategory[]>(
    '/items/categories?fields=name,slug&sort=name&limit=-1',
  ).then((r) => r.data.map(toCategory).filter((c): c is CategoryRef => c !== null));
  if (import.meta.env.PROD) categoriesCache = p;
  return p;
}

/** Toàn bộ bài đã xuất bản (thân bài còn là HTML thô) để dựng chỉ mục tìm kiếm lúc build — mới nhất trước. */
export async function listSearchDocs(): Promise<SearchDoc[]> {
  const { data } = await directusGet<RawPost[]>(
    '/items/posts?fields=title,slug,excerpt,body,published_at,category.name,tags.tags_id.name&sort=-published_at&limit=-1',
  );
  return data.map((p) => ({
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt ?? null,
    body: p.body ?? null,
    publishedAt: p.published_at ?? null,
    categoryName: p.category?.name ?? null,
    tagNames: (p.tags ?? []).map((t) => t.tags_id?.name ?? '').filter(Boolean),
  }));
}

/** Các tháng có bài (mới nhất trước) kèm số bài — trang /archive. Tháng theo giờ VN (archive.ts). */
export async function getArchiveMonths(): Promise<ArchiveMonth[]> {
  const { data } = await directusGet<{ published_at?: string | null }[]>(
    '/items/posts?fields=published_at&limit=-1',
  );
  return groupByMonth(data.map((p) => p.published_at ?? null));
}

/** Tất cả bài đã xuất bản trong một tháng (giờ VN), mới nhất trước. Một tháng hiếm khi quá 50 bài → gom hết các trang. */
export async function listPostsByMonth(year: number, month: number): Promise<PostSummary[]> {
  const { from, to } = monthRange(year, month);
  const items: PostSummary[] = [];
  for (let page = 1; ; page++) {
    const offset = (page - 1) * MAX_PAGE_SIZE;
    const { data } = await directusGet<RawPost[]>(
      `/items/posts?filter[published_at][_gte]=${encodeURIComponent(from)}` +
        `&filter[published_at][_lt]=${encodeURIComponent(to)}` +
        `&fields=${SUMMARY_FIELDS}&sort=-published_at&limit=${MAX_PAGE_SIZE}&offset=${offset}`,
    );
    items.push(...data.map(toSummary));
    if (data.length < MAX_PAGE_SIZE) return items;
  }
}

// ---- Hỗ trợ getStaticPaths (SSG — ADR-0006) ----

/** Tất cả slug bài đã xuất bản (dựng route tĩnh /posts/[slug]). */
export async function getAllPublishedPostSlugs(): Promise<string[]> {
  const { data } = await directusGet<{ slug: string }[]>(`/items/posts?fields=slug&limit=-1`);
  return data.map((p) => p.slug);
}

/** Slug + ngày xuất bản của mọi bài đã xuất bản — dùng cho `<lastmod>` trong sitemap. */
export async function listPostSitemapEntries(): Promise<
  { slug: string; publishedAt: string | null; updatedAt: string | null }[]
> {
  const { data } = await directusGet<
    { slug: string; published_at?: string | null; date_updated?: string | null }[]
  >(`/items/posts?fields=slug,published_at,date_updated&sort=-published_at&limit=-1`);
  return data.map((p) => ({
    slug: p.slug,
    publishedAt: p.published_at ?? null,
    updatedAt: p.date_updated ?? null,
  }));
}

export interface SlugRedirect {
  from: string;
  to: string;
}

/**
 * Gom slug cũ (`previous_slugs`) thành danh sách chuyển hướng. Bỏ giá trị không phải slug hợp lệ, slug cũ trùng
 * một bài đang sống (bài sống luôn thắng — không bao giờ che bài) và trùng giữa các bài (bài đầu tiên thắng).
 */
export function buildSlugRedirects(
  rows: { slug: string; previous_slugs?: unknown }[],
): SlugRedirect[] {
  const live = new Set(rows.map((r) => r.slug));
  const seen = new Set<string>();
  const out: SlugRedirect[] = [];
  for (const r of rows) {
    if (!Array.isArray(r.previous_slugs)) continue;
    for (const raw of r.previous_slugs) {
      const from = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(from) || live.has(from) || seen.has(from)) continue;
      seen.add(from);
      out.push({ from, to: r.slug });
    }
  }
  return out;
}

/** Slug cũ → slug hiện tại của bài đã xuất bản (dựng trang chuyển hướng /posts/<slug-cũ>). */
export async function getPostSlugRedirects(): Promise<SlugRedirect[]> {
  const { data } = await directusGet<{ slug: string; previous_slugs?: unknown }[]>(
    `/items/posts?fields=slug,previous_slugs&limit=-1`,
  );
  return buildSlugRedirects(data);
}

/** Slug các thẻ có bài đã xuất bản (dựng route tĩnh /tag/[slug]). Public chỉ đọc được thẻ như vậy (apply-permissions.sh). */
export async function getAllTagSlugs(): Promise<string[]> {
  const { data } = await directusGet<{ slug: string }[]>(
    `/items/tags?fields=slug&sort=slug&limit=-1`,
  );
  return data.map((t) => t.slug);
}

/** Slug các tác giả CÓ bài đã xuất bản (dựng route tĩnh /author/[slug]) — tác giả chưa có bài không có trang. */
export async function getAllAuthorSlugs(): Promise<string[]> {
  const { data } = await directusGet<{ author?: { slug?: string | null } | null }[]>(
    '/items/posts?fields=author.slug&limit=-1',
  );
  return [...new Set(data.map((p) => p.author?.slug ?? '').filter(Boolean))].sort();
}

/** Chuyên mục kèm mô tả + số bài đã xuất bản, theo tên. Build (PROD) cache 1 lần/tiến trình. */
let categoryInfosCache: Promise<CategoryInfo[]> | undefined;
export function listCategoryInfos(): Promise<CategoryInfo[]> {
  if (import.meta.env.PROD && categoryInfosCache) return categoryInfosCache;
  const p = Promise.all([
    directusGet<RawCategory[]>('/items/categories?fields=name,slug,description&sort=name&limit=-1'),
    directusGet<{ category?: { slug?: string | null } | null }[]>(
      '/items/posts?fields=category.slug&limit=-1',
    ),
  ]).then(([cats, posts]) => {
    const counts = new Map<string, number>();
    for (const post of posts.data) {
      const s = post.category?.slug;
      if (s) counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    return cats.data
      .map((c) => {
        const ref = toCategory(c);
        return ref
          ? { ...ref, description: c.description?.trim() || null, count: counts.get(ref.slug) ?? 0 }
          : null;
      })
      .filter((c): c is CategoryInfo => c !== null);
  });
  if (import.meta.env.PROD) categoryInfosCache = p;
  return p;
}

/** Tất cả slug chuyên mục (dựng route tĩnh /category/[slug]). */
export async function getAllCategorySlugs(): Promise<string[]> {
  const { data } = await directusGet<{ slug: string }[]>(`/items/categories?fields=slug&limit=-1`);
  return data.map((c) => c.slug);
}

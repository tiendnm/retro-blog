// DTO — hình dạng dữ liệu mà UI (page/component) làm việc.
// Khớp API Contract [docs/03d-api-contract.md §3]. ĐÂY KHÔNG phải hình dạng
// Directus: mọi item Directus được map sang các kiểu này trong `directus.ts`,
// UI không bao giờ chạm JSON gốc của Directus (P3 — decoupling).

/** Ảnh (cover/avatar): URL công khai + alt cho a11y. `null` nếu không có. */
export interface MediaRef {
  url: string;
  alt: string;
}

/** Tác giả rút gọn (dùng ở danh sách). */
export interface AuthorSummary {
  name: string;
  slug: string;
}

/** Tác giả đầy đủ (dùng ở chi tiết) — kèm avatar. */
export interface AuthorDetail extends AuthorSummary {
  avatar: MediaRef | null;
}

/** Hồ sơ tác giả (trang /author/<slug>) — thêm bio (văn bản thuần, nhiều dòng). */
export interface AuthorProfile extends AuthorDetail {
  bio: string | null;
}

/** Chuyên mục (độc quyền theo 03c). */
export interface CategoryRef {
  name: string;
  slug: string;
}

/** Chuyên mục kèm mô tả + số bài đã xuất bản (trang /categories và đầu trang chuyên mục). */
export interface CategoryInfo extends CategoryRef {
  description: string | null;
  count: number;
}

/** Thẻ (03c §2.4) — nhãn tự do, nhiều-nhiều với bài. */
export interface TagRef {
  name: string;
  slug: string;
}

/** Ngôn ngữ nội dung (ADR-0018). */
export type ContentLanguage = 'vi' | 'en';

/** Bản dịch tương ứng của một bài (bản kia đã xuất bản): ngôn ngữ + slug để dựng hreflang / nút chuyển ngôn ngữ. */
export interface PostTranslation {
  language: ContentLanguage;
  slug: string;
}

/** PostSummary — 03d §3.1 (trang danh sách). */
export interface PostSummary {
  id: string;
  title: string;
  slug: string;
  /** Ngôn ngữ của bài (ADR-0018). */
  language: ContentLanguage;
  excerpt: string | null;
  cover: MediaRef | null;
  publishedAt: string | null;
  author: AuthorSummary;
  /** Chuyên mục (Sprint 6.5) — bổ sung additive để card hiện chủ đề; `null` nếu bài không có. */
  category: CategoryRef | null;
  /** Thẻ (Sprint 11) — bổ sung additive; mảng rỗng nếu bài không có thẻ. */
  tags: TagRef[];
}

/** PostDetail — 03d §3.2 (trang chi tiết). */
export interface PostDetail {
  id: string;
  title: string;
  slug: string;
  /** Ngôn ngữ của bài (ADR-0018). */
  language: ContentLanguage;
  /** Bản dịch đã xuất bản (bài gốc ↔ bản tiếng Anh); `null` nếu chưa có. */
  translation: PostTranslation | null;
  excerpt: string | null;
  body: string | null;
  publishedAt: string | null;
  /** Ngày sửa gần nhất (date_updated); `null` nếu bài chưa từng sửa sau khi tạo. */
  updatedAt?: string | null;
  author: AuthorDetail;
  category: CategoryRef | null;
  cover: MediaRef | null;
  tags: TagRef[];
}

/** SiteSettings — 03d §3.4 (cấu hình site, singleton). Luôn có giá trị (fallback khi CMS chưa cấu hình). */
export interface SiteSettings {
  siteName: string;
  /** Mô tả mặc định (meta description). */
  description: string;
  /** Chữ footer, đã thay `{year}`. */
  footerText: string;
  /** Ảnh chia sẻ mặc định; `null` → dùng ảnh tĩnh mặc định. */
  defaultOgImage: MediaRef | null;
}

/** Metadata phân trang — 03d §4. */
export interface PageInfo {
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

/** Kết quả liệt kê: danh sách + metadata phân trang. */
export interface PostListResult {
  items: PostSummary[];
  pageInfo: PageInfo;
}

/** PageLink — trang tĩnh trong CMS (Giới thiệu, Liên hệ…), dùng để dựng liên kết chân trang. */
export interface PageLink {
  title: string;
  slug: string;
}

/** Page — trang tĩnh đầy đủ (`/<slug>`): nội dung HTML đã làm sạch + mô tả SEO. */
export interface PageDetail extends PageLink {
  /** Bản dịch đã xuất bản của trang (ADR-0018); `null` nếu chưa có. */
  translation?: PostTranslation | null;
  body: string | null;
  description: string | null;
  updatedAt: string | null;
}

// Tiện ích trình bày (presentation) — không phụ thuộc Directus.
import { DATE_LOCALE, DEFAULT_LOCALE, type Locale } from './locale';

/** Định dạng ngày ISO theo ngôn ngữ (mặc định tiếng Việt); rỗng nếu null. */
export function formatDate(iso: string | null, locale: Locale = DEFAULT_LOCALE): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(DATE_LOCALE[locale], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/** Văn bản nhiều dòng (bio, mô tả) → các đoạn, tách ở dòng trống; bỏ đoạn rỗng. `null` → []. */
export function paragraphs(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);
}

/** Tốc độ đọc ước tính (từ/phút) cho tiếng Việt trên màn hình — cố ý chậm hơn tiếng Anh vì bài kỹ thuật có nhiều thuật ngữ. */
const WORDS_PER_MINUTE = 200;

/** Số phút đọc ước tính của thân bài HTML (làm tròn lên, tối thiểu 1); 0 nếu không có chữ. */
export function readingMinutes(html: string | null | undefined): number {
  if (!html) return 0;
  const text = html.replace(/<[^>]*>/g, ' ');
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return words === 0 ? 0 : Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/** Chỉ coi là "có cập nhật" khi sửa sau ngày đăng ít nhất 1 ngày (sửa lỗi chính tả ngay hôm đăng không đáng ghi). */
export function wasUpdated(
  publishedAt: string | null,
  updatedAt: string | null | undefined,
): boolean {
  if (!publishedAt || !updatedAt) return false;
  const p = Date.parse(publishedAt);
  const u = Date.parse(updatedAt);
  return Number.isFinite(p) && Number.isFinite(u) && u - p >= 24 * 60 * 60 * 1000;
}

/** Ngày dạng tem "dd.mm.yyyy" (nhãn chữ pixel trên ảnh thẻ bài); rỗng nếu null/không hợp lệ. Cùng múi giờ với formatDate. */
export function formatStamp(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

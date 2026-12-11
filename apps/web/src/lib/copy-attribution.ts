// Ghi nguồn khi người đọc sao chép đoạn văn trong bài (thuần, không DOM → test được; script: scripts/copy-attribution.ts).
// KHÔNG chặn bôi đen/sao chép: chỉ nối thêm dòng "Nguồn: <tên bài> — <link>" vào nội dung dán, và chỉ khi đoạn chép đủ
// dài (một hai câu trở lên). Chép ngắn (mã chip, lệnh DOS, số hiệu linh kiện) hoặc chép trong khối mã thì giữ nguyên.

/** Số ký tự (không tính khoảng trắng) tối thiểu để nối dòng nguồn. */
export const MIN_ATTRIBUTION_CHARS = 150;

export interface CopyContext {
  text: string;
  /** Vùng chọn nằm trọn trong khối mã (`pre`/`code`). */
  inCode?: boolean;
}

export function shouldAttribute({ text, inCode = false }: CopyContext): boolean {
  return !inCode && text.replace(/\s+/g, '').length >= MIN_ATTRIBUTION_CHARS;
}

/** `label`: chữ "Nguồn" theo ngôn ngữ trang ("Source" ở bản tiếng Anh). */
export function attributionText(text: string, title: string, url: string, label = 'Nguồn'): string {
  return `${text.replace(/\s+$/, '')}\n\n${label}: ${title} — ${url}`;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function attributionHtml(html: string, title: string, url: string, label = 'Nguồn'): string {
  return `${html}<p>${escapeHtml(label)}: <a href="${escapeHtml(url)}">${escapeHtml(title)}</a></p>`;
}

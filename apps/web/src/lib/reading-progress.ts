// Thanh tiến độ đọc trên trang bài: tỉ lệ 0–1 của phần bài (<article>) đã đọc.
// 0 khi đầu bài chạm mép trên màn hình, 1 khi cuối bài chạm mép dưới (đã thấy hết bài).
// Bài ngắn lọt hết trong một màn hình → null (không cần thanh).
export interface ReadingProgressInput {
  scrollY: number;
  viewportHeight: number;
  /** Vị trí đầu bài tính từ đầu trang (px). */
  articleTop: number;
  articleHeight: number;
}

export function readingProgress({
  scrollY,
  viewportHeight,
  articleTop,
  articleHeight,
}: ReadingProgressInput): number | null {
  const distance = articleHeight - viewportHeight;
  if (viewportHeight <= 0 || distance <= 0) return null;
  const ratio = (scrollY - articleTop) / distance;
  return Math.min(1, Math.max(0, ratio));
}

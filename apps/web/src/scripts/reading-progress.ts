// Thanh tiến độ đọc (progressive enhancement: ẩn sẵn trong HTML, chỉ hiện khi có JS và bài dài hơn một màn hình).
// Tuân CSP (script-src 'self'). Không có transition: thanh bám theo cuộn từng khung hình, nên không có chuyển động
// tự chạy nào cần tắt cho prefers-reduced-motion. Đo lại mỗi khung vì ảnh tải muộn làm bài dài ra.
import { readingProgress } from '../lib/reading-progress';

const bar = document.querySelector<HTMLElement>('[data-reading-progress]');
const article = document.querySelector<HTMLElement>('article.post');

if (bar && article) {
  let ticking = false;
  const update = (): void => {
    ticking = false;
    const rect = article.getBoundingClientRect();
    const progress = readingProgress({
      scrollY: window.scrollY,
      viewportHeight: window.innerHeight,
      articleTop: rect.top + window.scrollY,
      articleHeight: rect.height,
    });
    bar.hidden = progress === null;
    if (progress !== null) bar.style.setProperty('--progress', String(progress));
  };
  const schedule = (): void => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  new ResizeObserver(schedule).observe(article);
  update();
}

// Nút "Lên đầu trang" (progressive enhancement: ẩn sẵn trong HTML, chỉ hiện khi có JS và đã cuộn sâu).
// Tuân CSP (script-src 'self'). Tôn trọng prefers-reduced-motion; sau khi lên đầu, trả tiêu điểm về link tên site ở header (không dùng skip-link: focus() làm nó hiện ra che header ngay cả khi bấm bằng chuột/chạm)
// để người dùng bàn phím/đọc màn hình không bị kẹt ở nút vừa ẩn đi.
import { shouldShowToTop } from '../lib/to-top';

const button = document.querySelector<HTMLButtonElement>('[data-to-top]');

if (button) {
  let ticking = false;
  const update = (): void => {
    ticking = false;
    const show = shouldShowToTop(window.scrollY, window.innerHeight);
    if (button.hidden === show) button.hidden = !show;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    },
    { passive: true },
  );
  update();

  button.addEventListener('click', () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    document.querySelector<HTMLElement>('.site-header .brand')?.focus({ preventScroll: true });
  });
}

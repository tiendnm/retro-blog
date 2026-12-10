// Tô mục đang đọc trong mục lục (aria-current="true") khi cuộn. Tuân CSP: file ngoài, không thư viện.
// Mục đang đọc = tiêu đề cuối cùng đã cuộn qua mép trên (+ một khoảng đệm).

const OFFSET = 120;

/** Chỉ số tiêu đề đang đọc: tiêu đề cuối có top <= offset; chưa tới tiêu đề nào → -1. */
export function activeIndex(tops: number[], offset = OFFSET): number {
  let idx = -1;
  for (let i = 0; i < tops.length; i++) {
    if (tops[i] <= offset) idx = i;
    else break;
  }
  return idx;
}

function init(): void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.toc a[href^="#"]')];
  if (links.length === 0) return;
  const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let current = -2;
  let ticking = false;
  const update = () => {
    ticking = false;
    const tops = targets.map((t) => (t ? t.getBoundingClientRect().top : Number.POSITIVE_INFINITY));
    const idx = activeIndex(tops);
    if (idx === current) return;
    links[current]?.removeAttribute('aria-current');
    if (idx >= 0) links[idx].setAttribute('aria-current', 'true');
    current = idx;
    // Chỉ mở mục con của phần đang đọc (CSS thu gọn các .toc__sub khác ở chế độ mục lục dính)
    const openLi = idx >= 0 ? links[idx].closest('ol > li') : null;
    for (const li of document.querySelectorAll('.toc ol > li.is-open')) {
      if (li !== openLi) li.classList.remove('is-open');
    }
    openLi?.classList.add('is-open');
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  update();
}

if (typeof document !== 'undefined') init();

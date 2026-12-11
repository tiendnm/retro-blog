// Sao chép đoạn dài trong thân bài → nội dung dán có thêm dòng "Nguồn: <tên bài> — <link>". Logic: lib/copy-attribution.ts.
// Không chặn chọn/sao chép; trình duyệt không hỗ trợ clipboardData thì để mặc định. Tuân CSP: không inline.
import { clientMessages, pageLocale } from '../i18n/client';
import { attributionHtml, attributionText, shouldAttribute } from '../lib/copy-attribution';

const prose = document.querySelector<HTMLElement>('.prose');

if (prose) {
  const url =
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? location.href;
  const title = document.querySelector('h1')?.textContent?.trim() || document.title;
  const source = clientMessages(pageLocale()).source;

  document.addEventListener('copy', (e: ClipboardEvent) => {
    const sel = document.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !e.clipboardData) return;
    const range = sel.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const el = common instanceof Element ? common : common.parentElement;
    // Chọn trong thân bài, hoặc vùng chọn lớn bao cả thân bài (vd Ctrl+A).
    if (!el || !range.intersectsNode(prose)) return;
    const text = sel.toString();
    if (!shouldAttribute({ text, inCode: !!el.closest('pre, code') })) return;

    const box = document.createElement('div');
    box.append(range.cloneContents());
    // Dán sang nơi khác (Word, email…) thì đường dẫn tương đối hỏng: đổi sang tuyệt đối, bỏ srcset (đã có src).
    for (const a of box.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      a.setAttribute('href', a.href);
    }
    for (const img of box.querySelectorAll<HTMLImageElement>('img')) {
      img.setAttribute('src', img.src);
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
    }
    e.clipboardData.setData('text/plain', attributionText(text, title, url, source));
    e.clipboardData.setData('text/html', attributionHtml(box.innerHTML, title, url, source));
    e.preventDefault();
  });
}

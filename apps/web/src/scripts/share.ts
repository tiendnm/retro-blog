// Nút "Sao chép liên kết" cuối bài. Nút ẩn sẵn trong HTML, chỉ hiện khi có JS (progressive enhancement).
// Thiết bị cảm ứng có Web Share API → mở bảng chia sẻ của hệ điều hành; còn lại → chép vào clipboard.
// Tuân CSP (script-src 'self'): không inline.

export {}; // module riêng: tránh trùng biến toàn cục (button/status) với script khác

const button = document.querySelector<HTMLButtonElement>('[data-share]');
const status = document.querySelector<HTMLElement>('[data-share-status]');

if (button) {
  button.hidden = false;
  const url =
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? location.href;
  const title = document.title;
  let timer: number | undefined;

  const say = (msg: string): void => {
    if (!status) return;
    status.textContent = msg;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      status.textContent = '';
    }, 3000);
  };

  button.addEventListener('click', async () => {
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (touch && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if ((e as DOMException).name === 'AbortError') return; // người dùng đóng bảng chia sẻ
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      say('Đã sao chép liên kết.');
    } catch {
      say('Không sao chép được — hãy chép từ thanh địa chỉ.');
    }
  });
}

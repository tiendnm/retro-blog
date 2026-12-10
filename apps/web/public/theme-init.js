// Đặt chế độ Sáng/Tối TRƯỚC khi trang vẽ ra (tránh chớp màu). Nạp chặn trong <head>, là file ngoài nên hợp CSP script-src 'self'.
// Danh sách hợp lệ = THEMES trong src/scripts/theme.ts trừ DEFAULT_THEME ("light": bộ màu ở :root, không đặt thuộc tính).
// Chưa chọn → theo cài đặt sáng/tối của máy.
(function () {
  // Báo "có JS" sớm để CSS thu gọn menu mobile ngay từ lần vẽ đầu (không chớp). Không JS → menu luôn hiện đủ.
  document.documentElement.classList.add('js');
  try {
    var ok = ['dark'];
    var t = localStorage.getItem('retro-theme');
    if (t === null && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      t = 'dark';
    }
    if (ok.indexOf(t) !== -1) {
      document.documentElement.setAttribute('data-theme', t);
    }
  } catch (e) {
    /* localStorage bị chặn: giữ chế độ mặc định */
  }
})();

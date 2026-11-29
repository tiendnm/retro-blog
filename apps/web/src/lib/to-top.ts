// Nút "Lên đầu trang": chỉ hiện khi đã cuộn qua khoảng 1,2 chiều cao màn hình (trang ngắn thì không cần).
export const SHOW_AFTER_VIEWPORTS = 1.2;

export function shouldShowToTop(scrollY: number, viewportHeight: number): boolean {
  return viewportHeight > 0 && scrollY > viewportHeight * SHOW_AFTER_VIEWPORTS;
}

# 07b — Design System

> 🎯 **Mục đích:** Bộ quy tắc thị giác dùng chung: token, nguyên tắc, hợp đồng của thành phần cơ sở, a11y và chuyển động. Trả lời "**dùng giá trị nào, thành phần phải thoả điều gì**". Bố cục từng trang và hành vi tương tác nằm ở [07-ui-ux](./07-ui-ux.md); cấu trúc site ở [07a-information-architecture](./07a-information-architecture.md).
> 🔗 **Liên quan:** [07-ui-ux](./07-ui-ux.md) · [07a-information-architecture](./07a-information-architecture.md) · [15-seo-accessibility](./15-seo-accessibility.md) · [09-coding-standards](./09-coding-standards.md)

---

> ℹ️ **Thiết kế F (12/2026, đang dùng thử)** — "nền yên + ba dấu ấn": nền trung tính và chữ thường để đọc; chất retro chỉ nằm ở (1) logo chữ pixel trên thanh đen tràn mép, (2) **một** màu nhấn hổ phách, (3) tem ngày chữ pixel trên ảnh. Thay cho bộ 8 theme + chất giấy trước đó. Tinh chỉnh tiếp sau thời gian dùng thật ([07 §1](./07-ui-ux.md)).
>
> 🧭 **§1–§6 trung lập framework** (chỉ nói về giá trị và hợp đồng). **§7 là RÌA:** nơi các giá trị này hiện thực trong mã.

## 1. Ranh giới tài liệu

| Câu hỏi | Trả lời ở |
|---|---|
| Màu, cỡ chữ, khoảng cách, độ rộng nào? Thành phần cơ sở phải đạt gì? A11y/chuyển động ra sao? | **07b (tài liệu này)** |
| Trang trông thế nào, bố cục ra sao, bấm vào thì chuyện gì xảy ra? | [07-ui-ux](./07-ui-ux.md) |
| Có những trang nào, URL và điều hướng ra sao? | [07a](./07a-information-architecture.md) |
| Giá trị nằm ở file nào, thành phần là file nào? | §7 dưới đây |

## 2. Nguyên tắc

1. **Token trước, giá trị sau:** mọi màu, cỡ chữ, khoảng cách, độ rộng lấy từ token; không viết giá trị rời trong từng thành phần. Màu định nghĩa ở `:root` (Sáng) và `:root[data-theme="dark"]` (Tối).
2. **Tương phản AA là điều kiện cần:** chữ trên mọi nền token phải ≥ 4,5:1 (§3.1).
3. **Nền yên, ba dấu ấn:** retro chỉ ở logo/nhãn chữ pixel, màu hổ phách và tem ngày; thân bài là chữ sans dễ đọc, không hoa văn nền, không bóng đổ trang trí. Không trộn nhiều "ẩn dụ" retro (cửa sổ Win 3.1, dấu nhắc DOS, giấy in…) trên cùng trang.
4. **Hổ phách là nền/vạch, không là màu chữ trên nền sáng** (tương phản thấp); trên nền tối hổ phách được làm màu chữ/liên kết.
5. **Tối giản thành phần:** thành phần mới chỉ thêm khi ≥ 2 nơi dùng; style tập trung, không rải theo trang.
6. **Một ngôn ngữ cho mọi thiết bị:** fluid, ít breakpoint (§3.4).

## 3. Token

### 3.1. Màu
Tương phản (WCAG, đo 2026-12-10), dạng `bg` / `surface` / `card`:

| Token | Sáng (`:root`) | Tối (`data-theme="dark"`) | Vai trò | Tương phản Sáng | Tương phản Tối |
|---|---|---|---|---|---|
| `--color-bg` | `#f5f3ee` | `#131216` | nền trang | — | — |
| `--color-surface` | `#ebe8e0` | `#1f1e23` | nền phụ (code, ô bảng) | — | — |
| `--color-card` | `#ffffff` | `#1b1a1f` | nền thẻ/khung | — | — |
| `--color-text` | `#17161b` | `#e9e4d8` | chữ chính | 16,2 / 14,7 / 18,0 | 14,7 / 13,1 / 13,6 |
| `--color-muted` | `#5c5a60` | `#a8a296` | chữ phụ, metadata | 6,1 / 5,6 / 6,8 | 7,3 / 6,5 / 6,8 |
| `--color-accent` | `#17161b` | `#ffb000` | liên kết (Sáng: màu mực + gạch hổ phách) | 16,2 / 14,7 / 18,0 | 10,2 / 9,0 / 9,4 |
| `--color-border` | `#d9d6cf` | `#34323a` | đường kẻ mảnh (trang trí) | — | — |
| `--color-rule` | `#17161b` | `#4a4752` | viền đậm (ảnh, khung) | — | — |
| `--amber` | `#ffb000` | `#ffb000` | màu nhấn duy nhất: nền nhãn, vạch, gạch chân, focus | — | — |
| `--ink` · `--on-ink` | `#17161b` · `#f1ede4` | `#0a0a0c` · `#f1ede4` | thanh đầu/chân trang, tem ngày, nút | `on-ink`/`ink` 15,4 | — |

- Cặp nhấn: hổ phách trên `--ink` 9,8 (Tối 10,8); `--on-amber` (`#17161b`) trên hổ phách 9,8; `--on-ink-muted` trên `--ink` 8,7.
- `--color-border` **chỉ trang trí**; không dùng làm dấu hiệu duy nhất để nhận biết một điều khiển.
- Tổ hợp mới phải được tính lại và ghi vào bảng này trước khi dùng.

### 3.2. Chữ (typography)
| Token | Giá trị | Dùng cho |
|---|---|---|
| `--font-sans` (= `--font-body`) | IBM Plex Sans 400/600 (+ nghiêng) | thân bài, đoạn tóm tắt |
| `--font-head` (= `--font-heading`) | IBM Plex Sans Condensed 700 | tiêu đề |
| `--font-mono` | IBM Plex Mono 400 | nhãn, metadata, menu, nút, code |
| `--font-pixel` | VT323 | **chỉ chữ ngắn**: logo, nhãn chuyên mục, tem ngày, tiêu đề phần, số thứ tự |
| `--text-xs … --text-3xl` | 0,8 · 0,9 · 1 · 1,125 · 1,4 · 1,85 · 2,6 rem | |
| `--leading-tight / body / relaxed` | 1,1 / 1,6 / 1,75 | thân bài dùng `relaxed`, cỡ 1,125 rem |

Mọi phông tự lưu trữ, có subset tiếng Việt. Mỗi trang đúng một `h1`.

### 3.3. Khoảng cách · viền
| Token | Giá trị |
|---|---|
| `--space-1 … --space-16` | 0,25 · 0,5 · 0,75 · 1 · 1,5 · 2 · 3 · 4 rem (có tên `1,2,3,4,6,8,12,16`; thang 4 px) |
| `--border-width` · `--radius-sm` | 1 px · 2 px |

Chưa định nghĩa: bóng đổ/hiệu ứng (chờ chốt phong cách).

### 3.4. Độ rộng · breakpoint
| Token | Giá trị | Dùng cho |
|---|---|---|
| `--container-max` | 1280 px | khung mọi trang; nội dung thanh đầu/chân trang thẳng mép khung |
| `--container-pad-x` | 1,25 rem | đệm ngang |
| `--reading-width` | 43 rem | cột đọc ≈ 70 ký tự |

Breakpoint (giá trị, không phải token): **1300 px** (trang bài: cột đọc giữa + mục lục dính lề trái; dưới mức này mục lục là hộp đầu bài), **1000 px** (trang chủ xếp một cột, lưới 2 cột), **720 px** (menu thu gọn, chân trang 2 cột), **600 px** (lưới 1 cột; lightbox), **420 px** (ẩn dòng phụ của logo).

### 3.5. Chế độ Sáng/Tối
- Hai chế độ: **Sáng** (mặc định, `:root`) và **Tối** (`data-theme="dark"`); chỉ ghi đè token màu.
- Chưa chọn → theo `prefers-color-scheme` của máy. Nút "☾ Tối / ☀ Sáng" ở header ([`scripts/theme.ts`](../apps/web/src/scripts/theme.ts)) đổi và lưu `localStorage['retro-theme']`; [`public/theme-init.js`](../apps/web/public/theme-init.js) áp **trước khi vẽ**. Không JS → nút ẩn, theo chế độ mặc định. Id cũ của 8 theme trước đây bị bỏ qua (coi như chưa chọn).
- `tests/theme.test.ts` bắt lệch giữa `THEMES`, khối CSS và `theme-init.js`.

## 4. Hợp đồng thành phần cơ sở

Mỗi thành phần phải thoả hợp đồng, bất kể cách hiện thực.

| Thành phần | Hợp đồng |
|---|---|
| **Liên kết** | Trong nội dung: gạch chân hổ phách 2 px (rê chuột 3 px). Tiêu đề thẻ: không gạch, rê chuột chạy vạch hổ phách dưới chữ. Điều hướng: không gạch |
| **Đầu trang** | Thanh `--ink` tràn mép + vạch hổ phách 4 px; logo chữ pixel; menu chữ mono hoa; nút Sáng/Tối cùng hàng, thẳng tâm chữ với menu |
| **Nhãn chuyên mục (kicker)** | Liên kết chữ pixel hoa trên nền hổ phách; rê chuột đảo nền `--ink` |
| **Tem ngày (stamp)** | `dd.mm.yyyy` chữ pixel, hổ phách trên `--ink`, góc dưới-trái ảnh thẻ; trang trí (ngày đọc được nằm ở metadata) |
| **Bài nổi bật (PostHero)** | Trang chủ: ảnh 16:9 + nhãn, tiêu đề lớn, tóm tắt, ngày, nút "Đọc tiếp" |
| **Dòng bài (PostRow)** | Cột "Mới đăng": số thứ tự chữ pixel + chuyên mục + tiêu đề + ngày |
| **Thẻ bài (PaperCard)** | Lưới: ảnh 3:2 + tem ngày, nhãn, tiêu đề, tóm tắt 3 dòng; **không** tag/tác giả; không ảnh → thẻ chữ có vạch hổ phách trên |
| **Chip** | Trang chuyên mục: viền đậm; đang xem nền `--ink` chữ hổ phách, có `aria-current="page"` |
| **Mục lục** | ≥ 1300 px: dính lề trái, chữ nhỏ nhạt, tô mục đang đọc (vạch hổ phách, `aria-current="true"`), chỉ mở mục con của phần đang đọc; bấm cuộn mượt. Hẹp hơn: hộp đầu bài thu gọn được |
| **Ảnh bìa (Cover)** | Hiện nếu có nguồn, không ảnh mặc định; ảnh bìa bài có `alt` thật |
| **Phân trang** | Vùng điều hướng có nhãn; trang hiện tại không phải liên kết, có `aria-current="page"`; chỉ hiện khi > 1 trang |
| **Nội dung bài (Prose)** | Một nơi định kiểu cho toàn bộ HTML thân bài; `h2` có vạch hổ phách phía trên; chú thích ảnh (đoạn chỉ có `<em>` ngay sau ảnh) chữ mono nhỏ; mã/bảng cuộn ngang khi tràn |
| **Khung trang** | skip-link → đầu trang → vùng nội dung chính → chân trang (3 cột: giới thiệu, chuyên mục, liên kết) |

## 5. Khả năng tiếp cận (a11y) trong thiết kế

Chuẩn mục tiêu **WCAG 2.2 AA**; checklist và kiểm thử ở [15 §B](./15-seo-accessibility.md).

- **Tương phản** theo §3.1.
- **Focus:** mọi phần tử tương tác khi nhận tiêu điểm bàn phím hiện viền hổ phách 2 px, cách 2 px. Không tắt outline mà không thay thế.
- **Landmark & skip-link:** đầu trang, vùng điều hướng, vùng nội dung chính, chân trang; skip-link ẩn tới khi nhận tiêu điểm, nhảy tới vùng nội dung. `lang="vi"`.
- **Heading:** đúng một `h1` mỗi trang, cấp không nhảy bậc.
- **Ảnh:** ảnh trang trí `alt=""`; ảnh mang nội dung có `alt` thật (người soạn nhập — [15 §B4](./15-seo-accessibility.md)).
- **Cỡ chạm & zoom:** bố cục không cuộn ngang ở 390 px; chữ dùng đơn vị tương đối nên phóng to theo cài đặt trình duyệt.

## 6. Chuyển động

- Chuyển động tối thiểu, chỉ để báo trạng thái (hover/focus, mở–đóng hộp xem ảnh, cuộn mượt tới mục). Ngoại lệ duy nhất tự chạy: con trỏ nhấp nháy sau dòng phụ của logo.
- Khi người dùng đặt `prefers-reduced-motion: reduce`: mọi hoạt ảnh/chuyển tiếp rút về ≈ 0 ms.
- Kiểm bằng tay, chưa tự động ([15 §B3](./15-seo-accessibility.md)).

---

## 7. Hiện thực (RÌA)

> Hiện tại token và style sống **trong mã**, không có nguồn thiết kế ngoài (không Figma): đây là bản chính. Khi lệch nhau, **CSS thật là nguồn đúng**; sửa tài liệu này theo.

| Nội dung | Nơi hiện thực |
|---|---|
| Mọi token (§3) | `apps/web/src/styles/global.css`, khối `:root` — **SSOT giá trị** |
| Style thành phần, nội dung bài, lightbox | cùng file; **một file CSS toàn cục**, không style cục bộ trong từng thành phần, không utility framework ([09 §7](./09-coding-standards.md)) |
| Rule `prefers-reduced-motion` | khối `@media` trong `global.css` (cũng là lý do rule `noImportantStyles` của Biome bị tắt — [09 §4](./09-coding-standards.md)) |
| Phông | gói `@fontsource/ibm-plex-sans`, `ibm-plex-sans-condensed`, `ibm-plex-mono`, `vt323` (latin + latin-ext + vietnamese), nạp trong `layouts/Base.astro` — không gọi CDN |
| Thành phần (Astro) | `Header` · `Footer` · `CategoryNav` (chip) · `PostHero` · `PostRow` · `PaperCard` · `PostListView` · `PostPage` · `CoverImage` · `Pagination` · `TagList` · `AuthorName` ở `apps/web/src/components/`; khung trang `layouts/Base.astro` |
| Biến cục bộ | `--lb-stage-h` (chiều cao khung xem ảnh) — chỉ dùng trong lightbox, không phải token dùng chung |
| Hành vi mục lục | `scripts/toc-spy.ts` (tô mục đang đọc, mở mục con) |
| Tên | thành phần PascalCase trùng tên file (`PaperCard.astro`); lớp CSS dạng khối `__phần` (`paper-card__img`) — [09 §3](./09-coding-standards.md) |

- Quy tắc ép: CI kiểm lint/format/typecheck/build; tương phản và a11y của trang xuất ra do job `site-checks` (axe + Lighthouse — [14 §2.1](./14-quality-gates.md)). **Chưa có** kiểm tự động rằng mã chỉ dùng token (không hardcode màu).
- Thêm token mới: thêm vào `:root`, ghi vào bảng §3 (kèm tương phản nếu là màu), rồi mới dùng.

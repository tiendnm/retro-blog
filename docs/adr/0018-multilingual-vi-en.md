# ADR-0018 — Song ngữ Việt–Anh: tiếng Anh dưới `/en`, mỗi bản dịch là một bài riêng

> **Status:** Accepted <!-- 2026-12-11, Product chốt 8 quyết định trong thread kế hoạch tiếng Anh -->
> **Ngày đề xuất:** 2026-12-11 · **Ngày Accepted:** 2026-12-11
> **Người quyết định:** Product
> **Nguyên tắc tuân thủ (Principles):** P2 (CMS-agnostic: ngôn ngữ là trường dữ liệu, không dùng tính năng Translations riêng của Directus), P3 (API-first: frontend chỉ thấy DTO có `language`), P6/P7 (chữ giao diện gom một chỗ), P9 (component không gọi CMS).

---

## Bối cảnh (Context)

Blog chỉ có tiếng Việt và tiếng Việt được ghi cứng khắp nơi: `<html lang="vi">`, `og:locale vi_VN`, RSS `<language>vi</language>`, JSON-LD `inLanguage: 'vi'`, ngày `vi-VN`, khoảng 40 file component/trang/script chứa chữ giao diện. Content Model (`posts`, `pages`, `categories`, `tags`, `site_settings`) không có trường ngôn ngữ.

Product muốn bổ sung tiếng Anh để người đọc quốc tế đọc được, và chốt (2026-12-11):

1. Tiếng Anh nằm dưới `/en/` cùng domain; mọi URL tiếng Việt hiện có giữ nguyên.
2. Dịch **toàn bộ** bài; từ nay bài mới đăng **cả hai thứ tiếng cùng lúc**.
3. Bài tiếng Anh có **slug tiếng Anh riêng**.
4. Mỗi bản dịch là **một bài riêng** trong Directus, nối về bài gốc.
5. Claude dịch theo giọng văn của tác giả.
6. Không tự chuyển ngôn ngữ theo trình duyệt; chỉ có nút chuyển.

## Quyết định (Decision)

**URL.** Tiếng Việt là ngôn ngữ mặc định, không tiền tố (`/`, `/posts/<slug>`…). Tiếng Anh có tiền tố `/en` cho mọi route (`/en`, `/en/posts/<slug-en>`, `/en/category/<slug>`, `/en/rss.xml`, `/en/search-index.json`…). Ngôn ngữ của trang suy ra từ đường dẫn (`apps/web/src/lib/locale.ts`).

**Chữ giao diện.** Gom vào `apps/web/src/i18n/vi.ts` (nguồn khóa), `en.ts` (cùng kiểu `Messages`, kiểm bằng typecheck + test) và `client.ts` (vài chục chuỗi cho script phía trình duyệt, chọn theo `<html lang>`). Từ điển build-time không đóng gói vào JS.

**Nội dung.** `posts` và `pages` thêm `language` (`vi` mặc định | `en`) và `translation_of` (M2O về bản tiếng Việt). Bản dịch có `status`, `slug`, `published_at`, `previous_slugs` riêng; dùng lại ảnh bìa, chuyên mục, thẻ của bản gốc. `categories` thêm `name_en`, `description_en`; `tags` thêm `name_en` (trống → dùng `name`); `site_settings` thêm `description_en`, `footer_text_en`. Thin client (`directus.ts`) nhận `locale`, mặc định `vi`. API Contract (`03d`) ghi trường mới (additive).

**SEO.** `<html lang>`, `og:locale` (+ `og:locale:alternate`) theo trang; `hreflang` vi/en/x-default (x-default → tiếng Việt) trên mỗi cặp bài và các trang tương ứng; canonical luôn tự trỏ; sitemap một file có `xhtml:link` alternate; RSS riêng cho mỗi ngôn ngữ; JSON-LD `inLanguage` + `workTranslation`/`translationOfWork`; chỉ mục tìm kiếm riêng cho mỗi ngôn ngữ.

**Chuyển ngôn ngữ.** Nút VI/EN ở header trỏ tới bản tương ứng của trang hiện tại (bài chưa có bản kia → trang chủ ngôn ngữ kia). Không redirect theo `Accept-Language`, không cookie.

## Nguyên tắc tuân thủ & đánh đổi (Principle Compliance — G1)

| Principle | Tuân thủ / Đánh đổi | Ghi chú |
|---|---|---|
| P2 CMS-agnostic | ✅ | `language` + `translation_of` là trường thường, chuyển CMS khác không phụ thuộc tính năng Translations của Directus |
| P3 API-first | ✅ | DTO thêm `language`, `translations` (additive) |
| P6/P7 | ✅ | Chữ giao diện ở một chỗ; component nhận ngôn ngữ từ URL, không thêm prop xuyên cây |
| P9 | ✅ | Trang/component vẫn chỉ gọi `directus.ts` |
| Hiệu năng | ⚠️ | Số trang build tăng gần gấp đôi; JS +~1,6 KB cho chữ phía trình duyệt |

## Các phương án đã cân nhắc (Alternatives Considered)

| Phương án | Ưu điểm | Nhược điểm | Vì sao không chọn |
|---|---|---|---|
| A. `/en` + bài riêng có `language`/`translation_of` (đã chọn) | Trạng thái/slug/ngày đăng riêng mỗi bản; Flow rebuild, preview, script đăng bài gần như giữ nguyên | Chuyên mục/thẻ/ảnh bìa phải chép sang bản dịch khi tạo | — |
| B. Interface Translations của Directus (`posts_translations`) | Soạn hai bản trên một màn hình | Trạng thái và slug theo ngôn ngữ phải tự thêm vào bảng dịch; query lồng phức tạp; gắn chặt Directus | Trái P2, đổi nhiều ở Flow/preview |
| C. Subdomain `en.retro.tiendnm.com` | Tách hẳn | Thêm route Caddy/Tunnel, chia uy tín SEO | Hạ tầng thêm, không lợi gì |
| D. Tự chuyển theo trình duyệt | Người đọc vào đúng ngôn ngữ ngay | Site tĩnh phải dùng JS/edge; bot và người dùng bị chuyển bất ngờ | Product chọn chỉ dùng nút |

## Hệ quả & Trade-off (Consequences)

**Tích cực:** URL tiếng Việt không đổi (không mất SEO cũ); bản dịch xuất bản độc lập; chữ giao diện có một nguồn.
**Tiêu cực / Đánh đổi:** build lâu hơn (gấp đôi số trang); sửa bản gốc không tự cập nhật bản dịch — quy trình đăng bài phải nhắc cập nhật bản tiếng Anh.
**Trung tính / Cần theo dõi:** Lighthouse/axe chạy trên cả trang `/en`; ngân sách thời gian build của receiver rebuild.

## Chi phí migration nếu thay thế trong tương lai (Migration Cost)

- **Tài liệu/thành phần phải sửa:** `directus.ts` (query theo `language`), schema snapshot, script đăng bài.
- **Tài liệu LÕI KHÔNG bị ảnh hưởng:** 03b (Domain Model chỉ thêm khái niệm ngôn ngữ của bài).
- **Dữ liệu cần di trú:** gán `language = 'vi'` cho bài/trang hiện có (giá trị mặc định của trường).
- **Mức chi phí ước tính:** Thấp — trường thường, có thể gộp vào Translations của Directus bằng một script nếu cần.

## Liên kết (Links)

- Nguyên tắc: [../03a-architecture-principles.md](../03a-architecture-principles.md) · API Contract: [../03d-api-contract.md](../03d-api-contract.md) · SEO: [../15-seo-accessibility.md](../15-seo-accessibility.md)
- Kế hoạch triển khai: [Sprint 17](../sprints/sprint-17.md)

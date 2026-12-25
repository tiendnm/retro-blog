# 🌐 Sprint 17 — Song ngữ Việt–Anh

> **Vai trò:** Fullstack · **Mục tiêu:** blog có bản tiếng Anh dưới `/en`, mọi bài có bản dịch, bài mới đăng hai thứ tiếng cùng lúc. Quyết định kiến trúc: [ADR-0018](../adr/0018-multilingual-vi-en.md).
> 🔗 [03d-api-contract](../03d-api-contract.md) · [15-seo-accessibility](../15-seo-accessibility.md) · [17-contributing](../17-contributing.md)

## Bối cảnh
- Product chốt 2026-12-11: `/en/` cùng domain, dịch toàn bộ, slug tiếng Anh riêng, mỗi bản dịch là bài riêng, Claude dịch, đăng hai thứ tiếng cùng lúc, chỉ dùng nút chuyển (không tự chuyển theo trình duyệt).
- URL tiếng Việt hiện có giữ nguyên tuyệt đối.

## Phạm vi
- [x] **Giai đoạn 1 — Quyết định:** ADR-0018, file sprint này.
- [x] **Giai đoạn 2 — Tách chữ giao diện:** `src/i18n/{vi,en,client}.ts`, `lib/locale.ts` + `lib/i18n.ts`, link nội bộ qua `localizePath`, ngày/nhãn tháng/dòng ghi nguồn theo locale. Không đổi gì với người đọc.
- [x] **Giai đoạn 3 — Content Model:** `posts`/`pages` thêm `language`, `translation_of`; `categories` thêm `name_en`, `description_en`; `tags` thêm `name_en`; `site_settings` thêm `description_en`, `footer_text_en`. Snapshot, quyền Public, API Contract, `directus.ts` (tham số `locale`, mặc định `vi`), test tích hợp. Apply prod chờ Product.
- [x] **Giai đoạn 4 — Trang `/en` + SEO + nút chuyển:** route tiếng Anh dùng chung view với tiếng Việt; `hreflang`, sitemap alternate, `/en/rss.xml`, JSON-LD, `/en/search-index.json`; nút VI/EN; axe, Lighthouse, check-site, Playwright; ảnh chụp và *Changed / Unchanged / Product should verify*.
- [ ] **Giai đoạn 5 — Dịch và đăng:** dịch toàn bộ bài đã đăng + trang Giới thiệu; bật nút chuyển; cập nhật quy trình viết/đăng bài để mỗi bài mới có bản tiếng Anh; gửi sitemap lên Search Console (Product).
  - Đã xong (kiểm trên production 2026-12-26): 6 bài + 3 trang tĩnh có bản `/en`, nút VI/EN hiện, sitemap có URL tiếng Anh; đã đối chiếu 6 bản dịch với bản gốc (bổ sung một mục nguồn thiếu ở bài Pentium 4).
  - Còn: đưa bước dịch vào quy trình viết/đăng bài; gửi sitemap lên Search Console (Product).

## Ngoài phạm vi / Backlog
- Ngôn ngữ thứ ba; dịch tự động khi lưu; đồng bộ tự động khi sửa bản gốc.

## Tiêu chí xong
- Mọi bài đã đăng có bản `/en/posts/<slug-en>` với `hreflang` hai chiều; URL tiếng Việt không đổi.
- Axe 0 serious/critical và Lighthouse trong ngân sách trên cả trang `/en`.
- CI (`quality`, `build`, `site-checks`) xanh.

## Kết quả
### Giai đoạn 1–2 (2026-12-11)
- Build tiếng Việt trên Directus seed (46 trang) cho HTML **giống hệt** trước khi tách chữ (chỉ khác tên file JS băm). JS +~1,6 KB (bộ chữ phía trình duyệt); từ điển build-time không vào bundle.
- Vitest: thêm `tests/i18n.test.ts` (đường dẫn theo ngôn ngữ, khóa vi/en khớp, số nhiều, định dạng ngày/tháng, dòng ghi nguồn).

### Giai đoạn 3 (2026-12-11)
- Snapshot thêm trường thuần additive (dry-run trên DB đã có dữ liệu: chỉ thêm cột, không đổi cột cũ). Quyền Public/Preview mở thêm đúng các trường mới; test tích hợp quyền 37/37.
- Build tiếng Việt vẫn giống hệt bản trước. Vitest thêm `tests/i18n-content.test.ts` (lọc theo `language`, ghép cặp bản dịch, tên chuyên mục/tag theo locale).

### Giai đoạn 4 (2026-12-11)
- Route `/en/*` bọc lại trang tiếng Việt (một view, `getStaticPaths` chung trong `lib/static-paths.ts`). Chưa có bài tiếng Anh nào: trang `/en` gắn `noindex`, không có `hreflang`, nút VI/EN ẩn, sitemap chỉ có URL tiếng Việt. Trang tiếng Việt chỉ thêm `"inLanguage":"vi"` trong JSON-LD.
- Có bản dịch (thử trên Directus local với một bài): `hreflang` vi/en/x-default hai chiều, `og:locale:alternate`, nút VI/EN ở header, dòng «Also available in…» đầu bài, sitemap `xhtml:link`, `/en/rss.xml`, `/en/search-index.json`, JSON-LD `workTranslation`/`translationOfWork`.
- check-site 60 trang OK; Playwright + axe 88 passed; Vitest 243; typecheck 0 lỗi.
- Deploy: dùng `./scripts/update.sh` (không `--web-only`) để schema được apply trước khi build web.

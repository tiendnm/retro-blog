# 03c — Content Model

> 🎯 **Mục đích:** Định nghĩa *các loại nội dung và field* mà người biên tập làm việc — độc lập với bất kỳ CMS nào. Đây là **nguồn sự thật (SSOT)** cho cấu trúc nội dung.
> 🔗 **Liên quan:** [03b-domain-model](./03b-domain-model.md) · [03d-api-contract](./03d-api-contract.md) · [03e-data-model](./03e-data-model.md)
> ▼ **Hiện thực (non-normative):** [05-cms](./05-cms.md)

---

> 🧭 **Tầng LÕI — TRUNG LẬP CMS.** Không dùng khái niệm/interface riêng của một CMS. Cách hiện thực trên CMS cụ thể: xem con trỏ hiện thực ở header. Xem [Nguyên tắc 0, P2 & P8](./03a-architecture-principles.md).

## 1. Nguyên tắc mô hình nội dung

- Dùng **kiểu field trung lập**: `text`, `rich-text`, `slug`, `datetime`, `enum`, `reference`, `media`, `boolean`, `number`. Không dùng tên interface của CMS.
- Mỗi loại nội dung ánh xạ tới thực thể miền ở [03b](./03b-domain-model.md).

## 2. Các loại nội dung (Content Types) — SSOT

### 2.1. Post (Bài viết)

| Field | Kiểu (trung lập) | Bắt buộc | Mô tả | Ràng buộc |
|---|---|---|---|---|
| title | text | ✅ | Tiêu đề | |
| slug | slug | ✅ | Định danh URL | duy nhất, ổn định (BR-2) |
| previous_slugs | danh sách chuỗi | ❌ | Slug cũ của bài (chỉ khi đã đổi slug sau xuất bản) | tạo trang chuyển hướng `/posts/<slug-cũ>`; không trùng bài đang sống |
| language | enum `vi`/`en` | ✅ | Ngôn ngữ của bài ([§6](#6-đa-ngôn-ngữ-i18n--khái-niệm)) | mặc định `vi` |
| translation_of | reference → Post | ❌ | Chỉ bản tiếng Anh: bài tiếng Việt gốc | trỏ tới bài `vi`; mỗi bài gốc tối đa một bản dịch |
| excerpt | text | ❌ | Tóm tắt | dùng cho list & SEO |
| body | rich-text | ✅ | Nội dung chính | |
| status | enum | ✅ | Trạng thái biên tập | theo state machine [03b §4](./03b-domain-model.md) |
| published_at | datetime | ❌ | Thời điểm xuất bản | bắt buộc khi status=Published |
| author | reference → Author | ✅ | Tác giả | |
| category | reference → Category | ❌ | Chuyên mục (độc quyền) | |
| tags | reference[] → Tag | ❌ | Thẻ (nhiều-nhiều) | xem §2.4 |
| cover | reference → Media | ❌ | Ảnh bìa | cần alt text (a11y [15](./15-seo-accessibility.md)) |

### 2.2. Author (Tác giả)

| Field | Kiểu (trung lập) | Bắt buộc | Mô tả | Ràng buộc |
|---|---|---|---|---|
| name | text | ✅ | Tên hiển thị | dùng trong DTO [03d](./03d-api-contract.md) |
| slug | slug | ✅ | Định danh URL tác giả | duy nhất, ổn định |
| bio | rich-text | ❌ | Giới thiệu ngắn | |
| avatar | reference → Media | ❌ | Ảnh đại diện | cần alt text |

### 2.3. Category (Chuyên mục)

| Field | Kiểu (trung lập) | Bắt buộc | Mô tả | Ràng buộc |
|---|---|---|---|---|
| name | text | ✅ | Tên chuyên mục | |
| slug | slug | ✅ | Định danh URL | duy nhất, ổn định |
| description | text | ❌ | Mô tả | |
| name_en / description_en | text | ❌ | Tên / mô tả tiếng Anh | trống → dùng bản tiếng Việt |
| parent | reference → Category | ❌ | Chuyên mục cha | cho phân cấp (theo [03b §2](./03b-domain-model.md)); không tạo vòng |

### 2.4. Tag (Thẻ)

> ✅ **Đã hiện thực (2026-11-01):** collection `tags`, bảng nối `posts_tags` và field `Post.tags` (nhiều-nhiều) có trong `schema.yaml`; Public chỉ đọc được thẻ gắn với ít nhất một bài đã xuất bản ([05-cms §2](./05-cms.md)). Trang `/tag/<slug>` — [15 §A4](./15-seo-accessibility.md).

| Field | Kiểu (trung lập) | Bắt buộc | Mô tả | Ràng buộc |
|---|---|---|---|---|
| name | text | ✅ | Tên thẻ | |
| slug | slug | ✅ | Định danh URL | duy nhất, ổn định |
| name_en | text | ❌ | Tên tiếng Anh | trống → dùng `name` |

### 2.5. Media (Ảnh/Tệp)

| Field | Kiểu (trung lập) | Bắt buộc | Mô tả | Ràng buộc |
|---|---|---|---|---|
| file | media | ✅ | Tệp/ảnh gốc | |
| alt | text | ✅ | Văn bản thay thế | **bắt buộc** cho a11y ([15](./15-seo-accessibility.md)) |
| caption | text | ❌ | Chú thích | |

### 2.6. SiteSettings (Cấu hình site) — singleton

> Chỉ **một bản ghi** cho cả site. Là cấu hình *nội dung* của site (không phải hạ tầng/bí mật) — xem [ADR-0012](./adr/0012-site-settings-singleton.md).

| Field | Kiểu (trung lập) | Bắt buộc | Mô tả | Ràng buộc |
|---|---|---|---|---|
| site_name | text | ✅ | Tên site (header, tiêu đề trang, og:site_name) | mặc định "Retro Blog" |
| description | text | ❌ | Mô tả mặc định (meta description) khi trang không có mô tả riêng | |
| footer_text | text | ❌ | Chữ footer | `{year}` → năm hiện tại |
| description_en / footer_text_en | text | ❌ | Mô tả / chữ footer cho trang `/en` | trống → chữ mặc định tiếng Anh |
| default_og_image | media | ❌ | Ảnh chia sẻ mặc định | khuyến nghị 1200×630; trống → ảnh tĩnh mặc định |

### 2.7. Page (Trang tĩnh)

> Trang độc lập do Editor soạn (Giới thiệu, Liên hệ, Chính sách riêng tư…), hiện ở `/<slug>` và liên kết ở chân trang. Không thuộc chuyên mục/tác giả/thẻ; không vào RSS.

| Field | Kiểu (trung lập) | Bắt buộc | Mô tả | Ràng buộc |
|---|---|---|---|---|
| title | text | ✅ | Tiêu đề trang | |
| slug | text | ✅ | Đường dẫn `/<slug>` | duy nhất; không trùng đường dẫn có sẵn của site (`posts`, `search`, `rss.xml`…) — trang trùng bị bỏ qua |
| body | rich text (HTML) | ❌ | Nội dung | làm sạch như Post.body (ADR-0011) |
| description | text | ❌ | Meta description | trống → mô tả mặc định của site |
| status | enum | ✅ | draft / published | chỉ `published` công khai |
| sort | integer | ❌ | Thứ tự ở chân trang (nhỏ trước) | trống → xếp cuối, theo tiêu đề |
| language / translation_of | như Post | ✅ / ❌ | Ngôn ngữ và trang gốc (bản dịch) | như Post |

## 3. Quan hệ giữa các loại nội dung

> Khớp với [03b §2](./03b-domain-model.md).

| Từ | Quan hệ | Tới | Ghi chú |
|---|---|---|---|
| Post | nhiều → 1 (bắt buộc) | Author | mỗi bài một tác giả |
| Post | nhiều → 0..1 | Category | độc quyền |
| Post | nhiều ↔ nhiều | Tag | ⏭️ Deferred (§2.4) — chưa hiện thực |
| Post | nhiều → 0..1 | Media (cover) | |
| Author / Category / Media | 1 → nhiều / được tham chiếu | Post | |
| Category | 0..1 → 1 | Category (parent) | phân cấp |

## 4. Trạng thái biên tập (Editorial States)

- Tham chiếu máy trạng thái ở [03b §4](./03b-domain-model.md): Nháp → Chờ duyệt → Đã xuất bản; nhánh Đã lên lịch. Ở đây chỉ liệt kê state khả kiến cho người biên tập; luật chuyển tiếp thuộc [03b](./03b-domain-model.md).

## 5. Luật xác thực & authoring

- Field `slug` (Post/Author/Category/Tag): **duy nhất & ổn định**; sinh từ tiêu đề/tên nhưng có thể chỉnh tay.
- Field đánh dấu ✅ ở §2 là bắt buộc.
- `Media.alt` **bắt buộc** (ảnh trang trí có thể để alt rỗng có chủ đích — quy ước ở [15](./15-seo-accessibility.md)).
- `published_at` bắt buộc khi `status=Published`.

## 6. Đa ngôn ngữ (i18n) — khái niệm

Quyết định: [ADR-0018](./adr/0018-multilingual-vi-en.md) (2026-12-11).

- **Ngôn ngữ:** tiếng Việt (mặc định) và tiếng Anh. Mỗi Post/Page có `language`.
- **Mô hình bản dịch:** bản dịch là **một Post/Page riêng** (`language = en`), trỏ về bản gốc bằng `translation_of`. Bản dịch có trạng thái, slug, ngày xuất bản riêng; dùng chung ảnh bìa, chuyên mục, thẻ với bản gốc (sao chép khi tạo).
- **Phân loại (Category/Tag) và SiteSettings** không tách bản ghi: thêm trường `*_en`, trống thì dùng bản tiếng Việt.

## 7. Con trỏ hiện thực (non-normative)

- Ánh xạ Content Type → collections/fields của CMS: xem [05-cms](./05-cms.md).
- Phơi bày qua API: [03d-api-contract](./03d-api-contract.md) (logic) → [06-api](./06-api.md) (hiện thực).

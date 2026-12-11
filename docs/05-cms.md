# 05 — CMS Mapping (Directus) — Implementation

> 🎯 **Mục đích:** Mô tả *cách hiện thực* Content Model trên CMS được chọn — collections, interface field, phân quyền, workflow. Tầng RÌA, gắn công nghệ.
> 🔗 **Liên quan:** [03c-content-model](./03c-content-model.md) ← SSOT · [03b-domain-model](./03b-domain-model.md) · [12-security](./12-security.md) · [06-api](./06-api.md)

---

> ⚙️ **Tầng RÌA (IMPLEMENTATION — gắn CMS).** Content Model *trung lập CMS* là **nguồn sự thật** ở [03c](./03c-content-model.md); máy trạng thái ở [03b](./03b-domain-model.md). Tài liệu này **không định nghĩa lại** loại nội dung/field — chỉ mô tả ánh xạ sang Directus.

## 0. Schema-as-code (artifact chính thức)

- Content model được version-control dưới dạng **Directus schema snapshot**: [`services/directus/snapshots/schema.yaml`](../services/directus/snapshots/schema.yaml).
- **Tái tạo schema** trên một Directus (volume trống): `pnpm schema:apply` (hoặc `docker compose exec directus npx directus schema apply --yes //directus/snapshots/schema.yaml`).
- Snapshot **không** phụ thuộc export thủ công UI; là nguồn tái lập cho mọi môi trường. Cập nhật schema → export lại snapshot & commit.

> 🧪 **Dữ liệu dev:** seed tối thiểu `services/directus/seed/seed-dev.mjs` (`pnpm seed:dev`) · **seed showcase có ảnh** `seed-showcase.mjs` (`pnpm seed:showcase`, chạy sau seed:dev; ảnh demo ở `seed/images/`, nguồn Picsum/Unsplash + retro grade — `build-images.py`) · **Fixture dogfooding** (dataset ~100 bài + edge/stress, deterministic, DEV-only) ở `services/directus/fixtures/` — xem [DESIGN.md](../services/directus/fixtures/DESIGN.md) (Sprint 4). Loader là adapter Directus duy nhất; generator/content độc lập backend.

## 1. Ánh xạ Content Type → Collection (Sprint 2)

> Ánh xạ từ [03c §2](./03c-content-model.md). Tag: thêm 2026-11-01 (xem `tags` bên dưới).

### `posts` ← Post ([03c §2.1](./03c-content-model.md))
| Field (03c) | Directus type | Interface | Ghi chú |
|---|---|---|---|
| title | string | input | required |
| slug | string | input | **unique**; **để trống khi tạo mới → tự sinh từ `title`** (xem §6 "Tự sinh slug"); `required: false` ở giao diện nhưng cột DB vẫn NOT NULL; auto-slugify khi gõ tay (`options.slug`) + help note |
| excerpt | text | input-multiline | help note: dùng cho list + SEO description (S6.5) |
| body | text | input-rich-text-html (WYSIWYG) | lưu **HTML**; toolbar giới hạn, không h1 ([ADR-0011](./adr/0011-body-stored-as-html-wysiwyg.md)); có căn trái/giữa/phải cho chữ và ảnh, kéo thả đổi cỡ ảnh (xem dưới) |
| status | string | select-dropdown | choices **draft/published**, default `draft`; help note (S6.5) |
| published_at | timestamp | datetime | help note: để trống → auto-set khi publish (Flow C1, S6.5) |
| author | uuid (M2O) | select-dropdown-m2o → `authors` | required; on_delete NO ACTION |
| category | uuid (M2O) | select-dropdown-m2o → `categories` | on_delete SET NULL |
| cover | uuid (M2O) | file-image → `directus_files` | on_delete SET NULL |
| tags | alias (M2M) | list-m2m → `tags` qua bảng nối `posts_tags` | xoá bài/xoá thẻ ⇒ xoá dòng nối (CASCADE) |

### `authors` ← Author ([03c §2.2](./03c-content-model.md))
| name (string, req) · slug (string, req, unique) · bio (text) · avatar (M2O → `directus_files`) |

### `categories` ← Category ([03c §2.3](./03c-content-model.md))
| name (string, req) · slug (string, req, unique) · description (text) · parent (M2O → `categories`, phân cấp, on_delete SET NULL) |

### `tags` ← Tag ([03c §2.4](./03c-content-model.md)) + bảng nối `posts_tags`
| name (string, req) · slug (string, req, unique) · posts (alias O2M ngược, ẩn — để phân quyền/lọc theo bài) |

`posts_tags` (ẩn): `id` (integer), `posts_id` → `posts`, `tags_id` → `tags`, cả hai on_delete CASCADE ([03e](./03e-data-model.md)).

### `site_settings` ← SiteSettings ([03c §2.6](./03c-content-model.md)) — **singleton** ([ADR-0012](./adr/0012-site-settings-singleton.md))
| site_name (string, req, default "Retro Blog") · description (text) · footer_text (string, `{year}`) · default_og_image (M2O → `directus_files`, SET NULL) — khoá chính `id` integer (singleton) |

### `pages` ← Page ([03c §2.7](./03c-content-model.md))
| title (string, req) · slug (string, req, unique) · body (text, rich-text HTML, cùng toolbar với `posts.body`) · description (text) · status (draft/published, default draft) · sort (integer) · date_updated (timestamp, tự cập nhật) — khoá chính `id` uuid |

Quyền: **Public** đọc `id,title,slug,body,description,sort,date_updated` và chỉ khi `status=published` (không có field `status`); **Editor** CRUD đầy đủ; **Preview** đọc (kể cả nháp). Thêm trang mới/đổi trạng thái → Flow rebuild-on-publish dựng lại site. Nội dung mẫu (Giới thiệu, Liên hệ, Chính sách riêng tư): `pnpm seed:pages` (chỉ tạo trang chưa có, không ghi đè bản Editor đã sửa).

### Media ← Media ([03c §2.5](./03c-content-model.md))
- **Dùng Directus Files (`directus_files`, built-in)** — *không tạo Media collection riêng*.
- Thêm field tuỳ biến: **`alt`** (string — a11y; **`required` ở form editor** từ S6.5, R6) · **`caption`** (string).
- Post.cover / Author.avatar tham chiếu `directus_files`.

> Mọi collection dùng khoá chính `id` kiểu **uuid** (auto-generate), **trừ `site_settings`** (singleton, `id` integer).

## 2. Phân quyền (Roles & Permissions)

> Directus 11 dùng mô hình **role → policy → permissions**. Public là *policy mặc định* (`$t:public_label`) gắn với access-row `role=null, user=null`; Admin/Editor là role gắn policy tương ứng.

### 2.1. Ma trận phân quyền

| Collection | **Public** (read-only) | **Editor** (`app_access`) | **Admin** (`admin_access`) |
|---|---|---|---|
| `posts` | read — **lọc `status=published` AND `published_at ≤ $NOW`**; field: `id,title,slug,excerpt,body,published_at,author,category,cover,tags` | create · read · update · delete | full |
| `authors` | read (mọi hàng); field: `id,name,slug,bio,avatar` | create · read · update · delete | full |
| `categories` | read (mọi hàng); field: `id,name,slug,description` | create · read · update · delete | full |
| `tags` | read — **chỉ thẻ có ≥ 1 bài `status=published`**; field: `id,name,slug` | create · read · update · delete | full |
| `posts_tags` | read — **chỉ dòng nối của bài `status=published` AND `published_at ≤ $NOW`**; field: `id,posts_id,tags_id` | create · read · update · delete | full |
| `directus_files` | read (mọi hàng); field: `id,alt,width,height` *(`/assets/<id>` + a11y + kích thước ảnh để điền `width`/`height` lúc build)* | create · read · update · delete | full |
| `directus_users`, `directus_roles`, `directus_policies` | — | — *(chỉ app-baseline: xem hồ sơ của chính mình; **không** tạo/sửa/xoá)* | full |

- **`$NOW`** = biến thời gian động của Directus → thực thi được yêu cầu "chỉ nội dung đã publish **và đã tới giờ**" (lịch phát hành cơ bản) ngay trong rule, không cần job nền.
- **Field allowlist (không `*`):** Public chỉ đọc đúng field cần cho hợp đồng [03d](./03d-api-contract.md). Field nội bộ thêm về sau (vd `internal_notes`, `status`) **không tự động lộ** — xin field ngoài allowlist → Directus trả `FORBIDDEN`. Đây là ranh giới chống-lộ (Sprint 2 Phase 3). Song ngữ ([ADR-0018](./adr/0018-multilingual-vi-en.md)) thêm vào allowlist: `posts`/`pages`.`language`, `translation_of`; `categories`.`name_en`, `description_en`; `tags`.`name_en`; `site_settings`.`description_en`, `footer_text_en` — đều là nội dung công khai.
- **Editor không quản trị user/role/policy** (không `admin_access`); chỉ thao tác nội dung. **Public không có** create/update/delete ở bất kỳ collection nào; không frontend auth, không public CMS users.
- `site_settings` (singleton): Public đọc **4 field** `site_name`/`description`/`footer_text`/`default_og_image`; Editor **read + update** (không create/delete). Sửa → Flow rebuild-on-publish kích hoạt rebuild.
- **Tags (Directus 11.3.5):** `$NOW` (và `_and`) lồng trong đường quan hệ O2M `tags → posts` làm Directus sinh SQL sai (HTTP 500 "unnamed portal parameter") nên quyền `tags` chỉ lọc `status=published`; `posts_tags` đi qua M2O nên lọc đủ cả `published_at`. Hệ quả: thẻ của bài *hẹn giờ chưa tới hạn* lộ **tên thẻ** (không lộ bài). Kiểm chứng trên Directus tạm: thẻ chỉ ở bài nháp và thẻ mồ côi không đọc được.
- `authors`/`categories`/`directus_files` cho Public đọc **mọi hàng** (dữ liệu tham chiếu để render bài) nhưng **giới hạn field** như trên — không lộ `parent`… (`authors.bio` và `categories.description` là văn bản giới thiệu do Editor viết để hiển thị công khai ở trang tác giả/chuyên mục, nên được đọc; thêm 2026-11-01, `apply-permissions.sh` nâng cấp tại chỗ). Cả hai là **văn bản thuần** (`input-multiline`), web hiển thị dạng đoạn văn đã thoát ký tự, không `set:html`.

### 2.2. Tái lập (reproducible) — **không thao tác thủ công**

> ⚠️ Directus schema snapshot **KHÔNG** bắt roles/policies/permissions. Vì vậy phân quyền được version-control ở **script tái lập**: [`services/directus/apply-permissions.sh`](../services/directus/apply-permissions.sh).

- Áp dụng: `pnpm permissions:apply` (sau khi Directus healthy & `pnpm schema:apply`). Script **idempotent** (bỏ qua phần đã cấu hình), dùng Admin API bằng `ADMIN_EMAIL`/`ADMIN_PASSWORD` từ `.env`.
- Kết hợp: `schema.yaml` (collections/fields/relations) **+** `apply-permissions.sh` (roles/policies/permissions) = tái lập đầy đủ CMS trên môi trường trống. Chi tiết bảo mật: [12-security §3](./12-security.md).

## 3. Workflow biên tập (draft → published)

Theo máy trạng thái [03b §4](./03b-domain-model.md); field `status` (enum `draft`/`published`, mặc định `draft`) tạo ở Phase 1.

1. Editor **tạo bài** → mặc định `status=draft`, `published_at` trống → **Public không thấy**.
2. Editor **xuất bản**: đặt `status=published` **và** `published_at` = thời điểm phát hành.
   - `published_at ≤ hiện tại` → Public **thấy** ngay.
   - `published_at` ở **tương lai** → Public **chưa thấy** cho tới khi tới giờ (lịch phát hành cơ bản, do rule `$NOW` đảm nhiệm — SSG cần rebuild để phản ánh, xem [ADR-0006](./adr/0006-render-strategy.md)).
3. Editor **gỡ công khai**: chuyển `published → draft` → Public không còn thấy.

> **Ngoài Sprint 2:** trạng thái `in-review`, scheduled-publish nâng cao (tự rebuild đúng giờ), phê duyệt nhiều cấp.

## 4. Preview bản nháp

Site công khai là tĩnh và chỉ chứa bài đã xuất bản, nên bản nháp được xem qua một **máy chủ xem trước riêng** (cách các headless CMS thường làm: render theo yêu cầu, không đi qua build tĩnh).

- **Thành phần:** container `preview` ([`apps/web/Dockerfile.preview`](../apps/web/Dockerfile.preview), cấu hình [`astro.preview.config.mjs`](../apps/web/astro.preview.config.mjs)) — Astro SSR (adapter Node) chỉ có **một route** `/posts/[slug]` ([`apps/web/preview/`](../apps/web/preview/pages/posts/%5Bslug%5D.astro)), dùng chung component hiển thị bài [`PostPage.astro`](../apps/web/src/components/PostPage.astro) với site tĩnh nên giao diện không lệch. Có dải "Bản xem trước", `noindex`, `Cache-Control: no-store`.
- **Dữ liệu:** thin client gửi `Authorization: Bearer $DIRECTUS_PREVIEW_TOKEN` — token tĩnh của user `Preview`. Token chỉ có tác dụng khi `PREVIEW_SERVER=1` (chỉ `Dockerfile.preview` đặt) nên **build SSG của site công khai không bao giờ lấy bản nháp** dù môi trường có sẵn token (test: `preview-token.test.ts`, và `publish-flow` chạy với token trong môi trường).
- **Quyền:** vai `Preview` ([`apply-preview.sh`](../services/directus/apply-preview.sh), chạy trong `setup_cms`): **chỉ đọc**, không admin, không app access; `posts` đọc mọi trạng thái (nháp, hẹn giờ) với allowlist trường như Public (không `status`); không đọc `users`/`roles`/`flows`… ([`scripts/integration/preview.test.mjs`](../scripts/integration/preview.test.mjs): đọc được nháp, không ghi, không chạm bề mặt hệ thống, token sai bị từ chối).
- **Chặn truy cập — dùng chung phiên đăng nhập Directus:** máy chủ xem trước phục vụ ở **`https://<CMS_DOMAIN>/preview/`** (cùng origin với admin). Trình duyệt tự gửi cookie phiên `directus_session_token`; Caddy (`forward_auth`, [`Caddyfile`](../Caddyfile)) hỏi Directus `GET /users/me?fields=id` — **200 mới cho qua, không phiên ⇒ 401** (không có mật khẩu riêng để quản lý). Đã kiểm trên Directus 11.17.4: đăng nhập `mode: session` ⇒ `/users/me` 200 với cookie, 401 khi thiếu. Header riêng cho `/preview/*`: `noindex`, `no-store`, CSP chặt, `frame-ancestors 'self'`. Test: `scripts/test-caddy-headers.sh` (dựng upstream giả: không/sai cookie ⇒ 401 và không chạm máy chủ xem trước; cookie hợp lệ ⇒ 200 + header đúng; site công khai `/preview/*` ⇒ 404).
- **Trong trang soạn bài:** `apply-preview.sh` đặt `posts.preview_url = https://<CMS_DOMAIN>/preview/posts/{{slug}}` → bật **Live Preview** của Directus. Vì khung cùng origin nên cookie đi kèm, không hỏi mật khẩu, không dính chặn cookie bên thứ ba. Bài mới cần lưu một lần để có slug (Flow tự sinh khi tạo). Nút **Save** thoát ra danh sách; muốn lưu và ở lại để xem preview, dùng **Ctrl+S** hoặc "Save and Stay" (ghi nhắc ở `note` của trường `title`).
- **Áp schema tay thì phải chạy lại `apply-preview.sh`:** snapshot ghi `preview_url: null`, nên `directus schema apply` riêng lẻ sẽ xoá nút preview. `update.sh` đã chạy `apply-preview.sh` ngay sau bước schema nên không bị; chỉ cần nhớ khi áp tay (`pnpm preview:apply`).
- **Thiết lập một lần (production):** chỉ cần thêm `DIRECTUS_PREVIEW_TOKEN` (`openssl rand -hex 32`) vào `.env.production`, chạy `./scripts/update.sh` (đầy đủ) rồi tạo lại container `caddy`. Không cần hostname/tunnel mới.
- **Đánh đổi:** HTML bản nháp được phục vụ trên origin của admin. Giảm thiểu: nội dung bài đã qua allowlist sanitize ([ADR-0013](./adr/0013-sanitize-body-html.md)) và CSP `script-src 'self'` (chỉ script của chính ứng dụng preview); chỉ Editor/Admin đã đăng nhập mới xem được.
- **Giới hạn:** chỉ xem **một bài**; liên kết sang trang khác (chuyên mục, thẻ, trang chủ) không có ở máy chủ xem trước. Cần đã đăng nhập CMS (chưa đăng nhập ⇒ 401).

## 5. Media & Assets

- Lưu trữ qua Directus Files (volume `directus_uploads`). Alt bắt buộc (a11y [15](./15-seo-accessibility.md)). Tối ưu ảnh nâng cao: ngoài Sprint 2.

## 6. Flows / Webhooks / Automation

- **Rebuild-on-publish:** Flow `action` trên `posts/categories/authors/site_settings/tags/pages` → webhook tới `web` ([`apply-rebuild-flow.mjs`](../services/directus/apply-rebuild-flow.mjs), [ADR-0008](./adr/0008-rebuild-on-publish.md)).
- **Tự sinh slug (2026-11-01):** [`apply-slug-flow.mjs`](../services/directus/apply-slug-flow.mjs) tạo, cho mỗi `posts`/`authors`/`categories`/`tags`, một Flow `filter` (chạy trước khi ghi) trên `items.create` và một Flow guard trên `items.update`. Tạo mới mà `slug` trống → sinh từ `title` (posts) hoặc `name` (còn lại): chữ thường, bỏ dấu tiếng Việt (`đ→d`), ký tự lạ thành `-`, tối đa 80 ký tự; trùng thì thêm `-2`, `-3`… (kiểm tra bằng Read Data quyền đầy đủ nên Editor cũng thấy bản ghi của người khác). Có gõ tay → chỉ chuẩn hoá, **không** thêm hậu tố (trùng → Directus báo unique). Slug **không đổi** khi sửa tiêu đề (URL ổn định, BR-2); cố xoá trắng slug khi sửa bị từ chối. Tên trùng ở `tags` tạo thẻ mới `…-2` (không gộp). Cần Directus ≥ 11.17 (ở 11.3.5 filter không sửa được payload). Chạy trong `setup_cms` của `update.sh`. **Đổi slug sau khi xuất bản (2026-11-02):** sửa `slug` rồi ghi slug cũ vào field `previous_slugs` (tags) của bài; lần build kế tiếp `/posts/<slug-cũ>` chuyển hướng sang URL mới (field nằm trong allowlist Public của `posts`).

## 7. Cấu hình & Môi trường (không chứa secret)

- Biến môi trường ở [`.env.example`](../.env.example) (DB, KEY/SECRET, ADMIN_*). Secrets: [12-security](./12-security.md).

### Căn lề và đổi cỡ ảnh trong trình soạn thảo

- **Căn lề bằng class, không bằng style inline.** CSP của site có `style-src 'self'` và bộ lọc HTML gỡ thuộc tính `style`, nên nếu để TinyMCE căn lề mặc định (`style="text-align:center"`) thì ra site mất. `tinymceOverrides.formats` (khai ở `posts.body` trong `schema.yaml`) buộc 3 nút căn lề gắn `align-left|align-center|align-right`: lên `<p>`, `<h2-4>`, `<blockquote>`, `<li>`, `<td>`, `<th>` cho chữ và lên chính `<img>` cho ảnh. Ảnh là block nên căn bằng `margin auto`; không có chữ chảy quanh ảnh.
- **Hai nơi phải khớp:** `sanitize-body.ts` chỉ cho đúng 3 class này (class lạ vẫn bị gỡ) và `global.css` (`.prose .align-*`). `content_style` trong `schema.yaml` là bản CSS cho khung soạn thảo, để hiển thị trong CMS giống ngoài site; đổi CSS ở một nơi thì sửa nơi kia.
- **Kéo thả đổi cỡ ảnh:** bật `object_resizing: img`. **Directus không nạp CSS nội dung mặc định của TinyMCE**, nên 4 tay nắm (`.mce-resizehandle`) có trong DOM nhưng cao 0px, người dùng chỉ thấy ảnh bị tô xanh mà không kéo được; `content_style` phải tự khai kiểu cho tay nắm, khung bóng khi kéo và viền ảnh đang chọn. TinyMCE ghi `width`/`height` lên `<img>` (bộ lọc đã cho phép). `optimizeBodyImages` giữ hai thuộc tính này khi tác giả đã đặt, nếu không mới lấy cỡ gốc từ `?width=&height=` của URL.
- Bài cũ không bị ảnh hưởng (không có class thì hiển thị như trước). Áp bằng `directus schema apply` (có trong `update.sh`).
- **Ảnh gốc rất lớn (vd. 4000×3000) làm editor giật:** khi chèn ảnh, ở hộp thoại "Add/Edit Image" chọn **Transformation Preset Key = `editor`**. Ảnh trong bài thành `/assets/<id>.jpg?key=editor`, editor chỉ tải bản ≤1200px WebP. Preset do `apply-asset-presets.mjs` tạo (có trong `update.sh`; chạy riêng: `pnpm presets:apply`). Site không đổi: `optimizeBodyImages` bỏ query và tự sinh srcset từ file gốc. Chưa chọn preset thì ảnh vẫn chèn bình thường (chỉ editor nặng hơn).
- **Kích thước ảnh chèn bằng preset:** URL `?key=editor` không mang kích thước, nên lúc build `getPostBySlug` hỏi Directus `/files?filter[id][_in]=…&fields=id,width,height` (một lần/bài) và điền `width`/`height` vào `<img>` để trình duyệt giữ chỗ. Thiếu quyền hay file không có kích thước thì ảnh vẫn hiện, chỉ không giữ chỗ. Ưu tiên: `width`/`height` do tác giả kéo → `?width=&height=` trong URL → kích thước file.

#!/usr/bin/env bash
# ============================================================================
# Retro Blog — cấu hình Roles / Policies / Permissions cho Directus 11.
# QUY TRÌNH TÁI LẬP (Sprint 2 Phase 2) — KHÔNG thao tác thủ công.
# Chạy sau khi Directus healthy & schema đã apply:  pnpm permissions:apply
# Idempotent: bỏ qua phần đã cấu hình.
#
# - Admin  : Administrator role sẵn có (full).
# - Editor : policy app_access + CRUD posts/authors/categories/directus_files;
#            KHÔNG quản trị users/roles/policies.
# - Public : read-only; posts lọc status=published AND published_at <= $NOW;
#            field allowlist (KHÔNG '*') → không tự lộ field nội bộ tương lai.
# ============================================================================
set -uo pipefail
BASE="${DIRECTUS_URL:-http://localhost:8055}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
# Biến môi trường truyền vào được ưu tiên; chỉ đọc .env (dev) khi thiếu.
if [ -z "${ADMIN_EMAIL:-}" ] || [ -z "${ADMIN_PASSWORD:-}" ]; then
  # shellcheck disable=SC1090
  if [ -f "$ROOT/.env" ]; then source <(grep -E '^(ADMIN_EMAIL|ADMIN_PASSWORD)=' "$ROOT/.env"); fi
fi
ADMIN_EMAIL="${ADMIN_EMAIL:?}"; ADMIN_PASSWORD="${ADMIN_PASSWORD:?}"

val() { node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const p=JSON.parse(d);let v=p.data;process.argv.slice(1).forEach(k=>{v=Array.isArray(v)?(v[0]||{})[k]:(v||{})[k]});console.log(v==null?'':v)}catch(e){console.log('')}})" "$@"; }
TOKEN=$(curl -sg -X POST "$BASE/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}" | val access_token)
[ -z "$TOKEN" ] && { echo "LOGIN FAILED"; exit 1; }
# -g/--globoff: BẮT BUỘC. curl mặc định coi [ ] là URL-globbing → làm hỏng mọi
# query filter[...] của Directus (trả rỗng, exit 3). Không có -g → idempotency sai.
api() { curl -sg -X "$1" "$BASE$2" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ${3:+-d "$3"}; }

# ---- Public policy id (động) ----
# Public = access-row có role NULL và user NULL (định nghĩa của Directus 11).
# Lưu ý: KHÔNG dùng filter[role][_null]=true trên /access — operator _null trên
# M2O của /access không lọc đúng (trả rỗng). Quét toàn bộ /access rồi tìm row.
PUB=$(api GET "/access?fields=policy,role,user&limit=-1" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const r=JSON.parse(d).data.find(x=>x.role==null&&x.user==null);process.stdout.write(r?r.policy:'')}catch(e){}})")
[ -z "$PUB" ] && { echo "PUBLIC POLICY NOT FOUND"; exit 1; }
echo "public policy: $PUB"

# ---- PUBLIC permissions (idempotent) ----
HAS_PUB=$(api GET "/permissions?filter[policy][_eq]=$PUB&filter[collection][_eq]=posts&aggregate[count]=id" | val count id)
if [ "${HAS_PUB:-0}" = "0" ] || [ -z "$HAS_PUB" ]; then
  echo "-> tạo Public read permissions"
  # FIELD ALLOWLIST — CHỈ field cần cho hợp đồng 03d. KHÔNG dùng '*': field nội bộ
  # thêm về sau sẽ KHÔNG tự động lộ ra Public API (Sprint 2 Phase 3 — bảo mật).
  # posts: rule status=published AND published_at<=$NOW + allowlist (không có 'status').
  api POST /permissions "{\"policy\":\"$PUB\",\"collection\":\"posts\",\"action\":\"read\",\"fields\":[\"id\",\"title\",\"slug\",\"previous_slugs\",\"excerpt\",\"body\",\"published_at\",\"author\",\"category\",\"cover\",\"tags\"],\"permissions\":{\"_and\":[{\"status\":{\"_eq\":\"published\"}},{\"published_at\":{\"_lte\":\"\$NOW\"}}]}}" >/dev/null
  # authors/categories: dữ liệu tham chiếu để render (bio/description là văn bản hiển thị công khai; KHÔNG lộ parent).
  api POST /permissions "{\"policy\":\"$PUB\",\"collection\":\"authors\",\"action\":\"read\",\"fields\":[\"id\",\"name\",\"slug\",\"bio\",\"avatar\"],\"permissions\":{}}" >/dev/null
  api POST /permissions "{\"policy\":\"$PUB\",\"collection\":\"categories\",\"action\":\"read\",\"fields\":[\"id\",\"name\",\"slug\",\"description\"],\"permissions\":{}}" >/dev/null
  # directus_files: id (dựng URL /assets/<id>) + alt (a11y) + width/height (điền kích thước ảnh lúc build, tránh xô lệch layout).
  api POST /permissions "{\"policy\":\"$PUB\",\"collection\":\"directus_files\",\"action\":\"read\",\"fields\":[\"id\",\"alt\",\"width\",\"height\"],\"permissions\":{}}" >/dev/null
  echo "   done public"
else
  echo "-> Public permissions đã có, bỏ qua"
fi

# ---- PUBLIC: site_settings (singleton, thêm ở Sprint 8 — ADR-0012; idempotent riêng) ----
HAS_SS=$(api GET "/permissions?filter[policy][_eq]=$PUB&filter[collection][_eq]=site_settings&aggregate[count]=id" | val count id)
if [ "${HAS_SS:-0}" = "0" ] || [ -z "$HAS_SS" ]; then
  echo "-> tạo Public read site_settings"
  api POST /permissions "{\"policy\":\"$PUB\",\"collection\":\"site_settings\",\"action\":\"read\",\"fields\":[\"site_name\",\"description\",\"footer_text\",\"default_og_image\"],\"permissions\":{}}" >/dev/null
fi

# ---- PUBLIC: pages (trang tĩnh Giới thiệu/Liên hệ/Chính sách…; idempotent riêng) ----
# Chỉ trang status=published; allowlist KHÔNG có 'status'. date_updated → <lastmod> sitemap.
HAS_PG=$(api GET "/permissions?filter[policy][_eq]=$PUB&filter[collection][_eq]=pages&aggregate[count]=id" | val count id)
if [ "${HAS_PG:-0}" = "0" ] || [ -z "$HAS_PG" ]; then
  echo "-> tạo Public read pages"
  api POST /permissions "{\"policy\":\"$PUB\",\"collection\":\"pages\",\"action\":\"read\",\"fields\":[\"id\",\"title\",\"slug\",\"body\",\"description\",\"sort\",\"date_updated\"],\"permissions\":{\"status\":{\"_eq\":\"published\"}}}" >/dev/null
fi

# ---- PUBLIC: Tags (Sprint 11 — 03c §2.4; idempotent riêng) ----
# Chỉ lộ tag CÓ ÍT NHẤT MỘT bài đã xuất bản và dòng nối của bài đã xuất bản → tên tag/quan hệ của bài nháp không lộ.
# LƯU Ý (Directus 11.3.5): `$NOW` lồng trong đường o2m `tags → posts` sinh SQL sai (lỗi 500 "unnamed portal parameter"),
# và `_and` lồng trong đường quan hệ cũng vậy → tags chỉ lọc `status = published` (đủ để ẩn tag của bài nháp; bài hẹn giờ
# chưa tới hạn chỉ lộ tên tag, không lộ bài). posts_tags đi qua M2O nên lọc đủ cả status lẫn published_at.
HAS_TAGS=$(api GET "/permissions?filter[policy][_eq]=$PUB&filter[collection][_eq]=tags&aggregate[count]=id" | val count id)
if [ "${HAS_TAGS:-0}" = "0" ] || [ -z "$HAS_TAGS" ]; then
  echo "-> tạo Public read tags + posts_tags"
  api POST /permissions "{\"policy\":\"$PUB\",\"collection\":\"tags\",\"action\":\"read\",\"fields\":[\"id\",\"name\",\"slug\"],\"permissions\":{\"posts\":{\"posts_id\":{\"status\":{\"_eq\":\"published\"}}}}}" >/dev/null
  api POST /permissions "{\"policy\":\"$PUB\",\"collection\":\"posts_tags\",\"action\":\"read\",\"fields\":[\"id\",\"posts_id\",\"tags_id\"],\"permissions\":{\"posts_id\":{\"status\":{\"_eq\":\"published\"},\"published_at\":{\"_lte\":\"\$NOW\"}}}}" >/dev/null
fi
# posts: thêm field `tags` vào allowlist Public (permission posts đã có từ trước → cập nhật tại chỗ).
PUB_POSTS=$(api GET "/permissions?filter[policy][_eq]=$PUB&filter[collection][_eq]=posts&fields=id,fields" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const r=JSON.parse(d).data[0];if(r&&!r.fields.includes('tags'))process.stdout.write(r.id+' '+JSON.stringify([...r.fields,'tags']))}catch(e){}})")
if [ -n "$PUB_POSTS" ]; then
  echo "-> thêm 'tags' vào allowlist Public của posts"
  api PATCH "/permissions/${PUB_POSTS%% *}" "{\"fields\":${PUB_POSTS#* }}" >/dev/null
fi

# ---- PUBLIC: authors.bio + categories.description (Sprint 11 — trang tác giả / chuyên mục) ----
# Cả hai là văn bản giới thiệu do Editor viết để HIỂN THỊ CÔNG KHAI → thêm vào allowlist (permission authors/categories đã có
# từ trước → cập nhật tại chỗ, idempotent). `parent` (categories) vẫn KHÔNG lộ.
# posts.date_updated: ngày sửa gần nhất (hệ thống tự đặt) → <lastmod> sitemap + dateModified JSON-LD; không nhạy cảm.
# posts.previous_slugs: slug cũ của bài, để dựng trang chuyển hướng /posts/<slug-cũ> (đã nằm trong URL công khai cũ → không nhạy cảm).
# directus_files.width/height: kích thước ảnh (metadata không nhạy cảm) để điền width/height cho ảnh chèn bằng preset `editor`.
# Song ngữ (ADR-0018): ngôn ngữ của bài/trang, liên kết bản dịch → bản gốc, tên/mô tả tiếng Anh — đều để hiển thị công khai ở /en.
for spec in "authors:bio" "categories:description" "posts:previous_slugs" "posts:date_updated" "directus_files:width" "directus_files:height" \
  "posts:language" "posts:translation_of" "pages:language" "pages:translation_of" \
  "categories:name_en" "categories:description_en" "tags:name_en" "site_settings:description_en" "site_settings:footer_text_en"; do
  COL="${spec%%:*}"; FLD="${spec#*:}"
  PERM=$(api GET "/permissions?filter[policy][_eq]=$PUB&filter[collection][_eq]=$COL&fields=id,fields" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const f=process.argv[1];const r=JSON.parse(d).data[0];if(r&&!r.fields.includes(f))process.stdout.write(r.id+' '+JSON.stringify([...r.fields,f]))}catch(e){}})" "$FLD")
  if [ -n "$PERM" ]; then
    echo "-> thêm '$FLD' vào allowlist Public của $COL"
    api PATCH "/permissions/${PERM%% *}" "{\"fields\":${PERM#* }}" >/dev/null
  fi
done

# ---- EDITOR policy + role + access + permissions (idempotent) ----
ED_ROLE=$(api GET "/roles?filter[name][_eq]=Editor&fields=id" | val id)
if [ -z "$ED_ROLE" ]; then
  echo "-> tạo Editor policy/role"
  ED_POL=$(api POST /policies '{"name":"Editor","icon":"edit","admin_access":false,"app_access":true}' | val id)
  ED_ROLE=$(api POST /roles '{"name":"Editor","icon":"edit"}' | val id)
  api POST /access "{\"role\":\"$ED_ROLE\",\"policy\":\"$ED_POL\"}" >/dev/null
  for c in posts authors categories directus_files; do
    for a in create read update delete; do
      api POST /permissions "{\"policy\":\"$ED_POL\",\"collection\":\"$c\",\"action\":\"$a\",\"fields\":[\"*\"]}" >/dev/null
    done
  done
  echo "   Editor policy=$ED_POL role=$ED_ROLE"
else
  echo "-> Editor role đã có ($ED_ROLE), bỏ qua"
fi

# ---- EDITOR: site_settings (read + update; singleton → không create/delete) ----
ED_POL=$(api GET "/access?filter[role][_eq]=$ED_ROLE&fields=policy" | val policy)
HAS_ESS=$(api GET "/permissions?filter[policy][_eq]=$ED_POL&filter[collection][_eq]=site_settings&aggregate[count]=id" | val count id)
if [ -n "$ED_POL" ] && { [ "${HAS_ESS:-0}" = "0" ] || [ -z "$HAS_ESS" ]; }; then
  echo "-> tạo Editor permissions site_settings"
  for a in read update; do
    api POST /permissions "{\"policy\":\"$ED_POL\",\"collection\":\"site_settings\",\"action\":\"$a\",\"fields\":[\"*\"]}" >/dev/null
  done
fi
# ---- EDITOR: tags + posts_tags (Sprint 11; CRUD đầy đủ như posts/categories) ----
HAS_ETAG=$(api GET "/permissions?filter[policy][_eq]=$ED_POL&filter[collection][_eq]=tags&aggregate[count]=id" | val count id)
if [ -n "$ED_POL" ] && { [ "${HAS_ETAG:-0}" = "0" ] || [ -z "$HAS_ETAG" ]; }; then
  echo "-> tạo Editor permissions tags + posts_tags"
  for c in tags posts_tags; do
    for a in create read update delete; do
      api POST /permissions "{\"policy\":\"$ED_POL\",\"collection\":\"$c\",\"action\":\"$a\",\"fields\":[\"*\"]}" >/dev/null
    done
  done
fi
# ---- EDITOR: pages (CRUD đầy đủ) ----
HAS_EPG=$(api GET "/permissions?filter[policy][_eq]=$ED_POL&filter[collection][_eq]=pages&aggregate[count]=id" | val count id)
if [ -n "$ED_POL" ] && { [ "${HAS_EPG:-0}" = "0" ] || [ -z "$HAS_EPG" ]; }; then
  echo "-> tạo Editor permissions pages"
  for a in create read update delete; do
    api POST /permissions "{\"policy\":\"$ED_POL\",\"collection\":\"pages\",\"action\":\"$a\",\"fields\":[\"*\"]}" >/dev/null
  done
fi
echo "DONE"

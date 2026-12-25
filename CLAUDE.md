# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Tổng quan

Blog headless phong cách retro: **Astro 7** (site tĩnh) + **Directus 11** (headless CMS) + **PostgreSQL 16**, đóng gói bằng Docker Compose. Production chạy tại nhà qua Cloudflare Tunnel + Caddy. Tài liệu (tiếng Việt) rất đầy đủ trong `docs/` — bắt đầu từ `docs/README.md`; quyết định kiến trúc ở `docs/adr/`. Toàn bộ docs/comment/commit message của repo viết bằng tiếng Việt.

## Bố cục repo

- `apps/web/` — site Astro (lockfile riêng, **không dùng pnpm workspace** → luôn `pnpm install --ignore-workspace`). `apps/web/preview/` + `astro.preview.config.mjs` + `Dockerfile.preview` là app SSR riêng (một route `/posts/[slug]`) để xem trước bản nháp.
- `e2e/` — Playwright + axe + Lighthouse CI chạy trên `apps/web/dist` đã build; lockfile riêng để image web không kéo theo trình duyệt.
- `services/directus/` — schema snapshot (`snapshots/schema.yaml`), `apply-*.sh|mjs` (quyền, preview, theme, preset ảnh, Flow rebuild), `seed/`, `fixtures/` (framework sinh/nạp dataset).
- `services/rebuild/` (receiver rebuild-on-publish, chạy trong container `web`), `services/ops/` (backup, healthcheck, scheduler — container `ops`).
- `scripts/` — deploy/update/restore-drill, `check-site.mjs`, `check-docs.mjs`, `test-caddy-headers.sh`, `integration/` (test cần stack Directus thật).
- Gốc: `docker-compose.yml` (dev), `docker-compose.prod.yml` + `docker-compose.tunnel.yml` (production), `Caddyfile`.

## Lệnh thường dùng

Stack chạy hoàn toàn trong Docker (không cần Node trên host để chạy). Node ≥ 22.23.4 + pnpm 10 chỉ cần cho tooling/test trên host.

```bash
cp .env.example .env              # đổi change_me_*, sinh KEY/SECRET: openssl rand -hex 32
pnpm start | stop | restart | logs | status | down     # wrapper docker compose (ở gốc repo)
# Lần đầu (Directus còn trống), tất cả idempotent:
pnpm schema:apply && pnpm permissions:apply && pnpm seed:dev   # + seed:showcase, preview:apply, presets:apply, theme:apply
```
Site: http://localhost:4321 · Directus admin: http://localhost:8055/admin.

Kiểm tra chất lượng (giống CI job `quality`), chạy trong `apps/web`:
```bash
pnpm install --frozen-lockfile --ignore-workspace
pnpm exec biome lint . && pnpm format:check && pnpm typecheck && pnpm test
pnpm exec vitest run tests/rss.test.ts            # một file test
pnpm exec vitest run -t "tên test"                # một test theo tên
pnpm format                                       # tự sửa format (Biome)
```
Ở gốc repo: `pnpm docs:check` (link/neo tài liệu + không còn TODO/TBD ngoài `docs/.todo-allowlist`), `node --test services/rebuild/webhook.test.mjs`, `node --test scripts/check-site.test.mjs`, `bash scripts/test-caddy-headers.sh`, `node --test --test-concurrency=1 scripts/integration/` (cần Directus đang chạy + đã apply schema/permissions/seed). Kiểm site đã build: `node scripts/check-site.mjs apps/web/dist --site-url=...`; E2E: `cd e2e && pnpm exec playwright test`.

Không có Node local: `docker build -t retro-web apps/web && docker run --rm retro-web pnpm test`.

Fixture dogfooding (chỉ dev, guard chỉ chạy với Directus localhost): `pnpm fixtures:load -- --profile large`, `pnpm fixtures:reset -- --set edge`.

Production: `./scripts/deploy-home.sh` (lần đầu), `./scripts/update.sh [--web-only]`; lệnh compose dùng `--env-file .env.production` (`COMPOSE_FILE` nằm trong file đó). Backup/restore: `pnpm backup`, `pnpm restore`.

## Kiến trúc

- **Site tĩnh, rebuild-on-publish:** `astro build` kéo dữ liệu từ Directus lúc build; chỉ bài đã xuất bản nằm trong `dist/`. Khi publish trong Directus, một Flow gọi webhook → receiver trong container `web` (`services/rebuild/`) build lại. Bản nháp được render theo yêu cầu bởi container `preview` (SSR), dùng chung phiên đăng nhập Directus.
- **Ranh giới CMS:** `pages`/`components` **không** gọi CMS trực tiếp — mọi truy cập đi qua `apps/web/src/lib/directus.ts` (thin client; DTO ở `types.ts`). Frontend chỉ phụ thuộc API Contract (`docs/03d-api-contract.md`), không phụ thuộc chi tiết Directus. Logic thuần (rss, json-ld, sanitize-body, rewrite-assets, search, toc…) tách vào `src/lib/` để test được; không đặt logic nghiệp vụ trong `.astro`.
- **Cấu hình Directus là code:** schema (`schema.yaml`), quyền (`apply-permissions.sh`), vai Preview, theme, preset ảnh đều áp bằng script idempotent — thay đổi content model phải cập nhật snapshot.
- **Edge:** Caddy đặt header bảo mật (có test riêng `test-caddy-headers.sh`), Cloudflare Tunnel là ingress (không mở cổng). Postgres nằm trong compose ở production, dev dùng instance host (:5433).
- **CI** (`.github/workflows/ci.yml`): job `quality` (lint/format/typecheck/vitest/docs:check/shellcheck/test script), `build` (dựng Directus thật + seed + build + test tích hợp quyền/publish flow), `site-checks` (check-site, Playwright+axe, Lighthouse) — `quality` và `build` bắt buộc trên `main`.

## Quy trình làm việc (docs/17-contributing.md)

- Công việc theo sprint: một file `docs/sprints/sprint-N.md` (mục tiêu, checkbox, "Kết quả"). Commit nhỏ, một mục đích; CI xanh là bằng chứng chất lượng.
- **Dừng chờ Product (không tự quyết)** khi đụng: hạ tầng/deploy, bảo mật/quyền, schema/Content Model/API Contract, kiến trúc. Việc tooling, test, docs, format, seed thì commit liên tục.
- Việc ngoài scope: ghi Backlog trong brief, không tự sửa. Ưu tiên thay đổi additive; ADR (`docs/adr/`) chỉ cho quyết định khó đảo ngược.
- Thay đổi giao diện Reader/UI/SEO: kèm build preview, smoke test route liên quan, URL local + screenshot, và 3 mục *Changed / Unchanged / Product should verify*.
- Thêm doc mới thì cập nhật bảng trong `docs/README.md`; không dùng header Trạng thái/Owner/Cập nhật lần cuối.

## Bẫy khi dev (docs/17a-dev-environment.md)

- **Dev trên Windows: chạy web trực tiếp trên host, không dùng container `web`** (Vite trong container không nhận thay đổi file qua bind mount). Chỉ dựng Directus: `docker compose up -d directus` (Postgres dùng instance sẵn có ở :5433, DB `retro-blog`; `.env` ở gốc, `DIRECTUS_INTERNAL_URL=http://localhost:8055`). Rồi trong `apps/web`: `pnpm install --ignore-workspace`, đặt `DIRECTUS_INTERNAL_URL` và `PUBLIC_DIRECTUS_URL` = `http://localhost:8055` trong shell (`directus.ts` đọc `process.env`, `pnpm dev` không đọc `.env` ở gốc), `pnpm dev` → http://localhost:4321 có hot reload. Đừng chạy `docker compose up` không tên service (sẽ dựng cả `web`).
- `ADMIN_EMAIL/ADMIN_PASSWORD` trong `.env` chỉ có tác dụng khi bootstrap DB trống; với DB đã có admin, các script `permissions:apply`/`seed:dev` cần đúng thông tin admin hiện có.
- Đổi schema Directus dùng `pnpm schema:apply`, không cần restart web.
- `FORBIDDEN … status` khi gọi `/items/posts` không đăng nhập là bình thường (Public không có quyền trường `status`).
- Cổng 4321 (web), 8055 (Directus), 5433 (Postgres) phải trống. Muốn review trên dữ liệu thật: `scripts/dev-pull-prod.sh`.

## Quy ước

- Biome là nguồn sự thật cho style (`apps/web/biome.json`): 2 space, nháy đơn, semicolon, trailing comma `all`, lineWidth 100. Biome **chưa** format `.astro` (chỉ `astro check`) ; script Node ngoài `apps/web` lint bằng `apps/web/node_modules/.bin/biome lint --config-path=tools/biome-scripts services scripts e2e/*.mjs e2e/tests`.
- Tên: component PascalCase; module trong `src/lib` kebab-case; test `tên-module.test.ts` đặt ở `apps/web/tests/`; script CLI kebab-case `.mjs`/`.sh`.
- Script shell phải qua `shellcheck -S warning` (CI); script Node thuần `.mjs`, không phụ thuộc ngoài.
- Thay đổi ảnh hưởng trang xuất ra không được làm hỏng axe (0 serious/critical) hay ngân sách Lighthouse. Sửa docs phải giữ `pnpm docs:check` xanh.
- Commit theo Conventional Commits, mô tả tiếng Việt (vd. `fix(site-checks): …`, `perf(web): …`). Quy tắc đóng góp/merge: `docs/17-contributing.md`, `docs/14-quality-gates.md`.

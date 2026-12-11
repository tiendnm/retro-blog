// Đóng watermark ảnh thân bài LÚC BUILD (chỉ chạy phía server khi `astro build` site công khai).
// Ảnh gốc Directus giữ nguyên; mỗi ảnh được tải bản gốc MỘT lần, sinh đủ các cỡ (WATERMARK_WIDTHS) dạng webp có chữ
// "retro.tiendnm.com" ở góc, lưu vào thư mục cache bền giữa các lần build (prod: volume /out) — lần rebuild sau chỉ xử
// lý ảnh mới. Bước cuối build (integrations/watermark.ts) chép đúng các file HTML tham chiếu vào dist/_astro/wm/.
// Lỗi ở một ảnh (tải hỏng, định dạng lạ…) KHÔNG làm hỏng build: ảnh đó rơi về URL Directus như trước.
import { existsSync } from 'node:fs';
import { mkdir, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { WATERMARK_WIDTHS, watermarkFileName, watermarkSvg } from './watermark';

/** Thư mục cache: WATERMARK_CACHE_DIR, hoặc volume output của container web (/out), hoặc node_modules/.cache khi dev. */
export function watermarkCacheDir(env = process.env, hasOut = existsSync('/out')): string {
  if (env.WATERMARK_CACHE_DIR) return env.WATERMARK_CACHE_DIR;
  return hasOut ? '/out/.cache/watermark' : join(process.cwd(), 'node_modules/.cache/watermark');
}

/**
 * Đóng watermark có bật không: chỉ khi build production của site công khai. Tắt ở dev (`astro dev`), ở máy chủ xem trước
 * bản nháp (PREVIEW_SERVER=1 — ảnh nháp không cần, và máy chủ đó không phục vụ dist/_astro/wm) và khi WATERMARK=0.
 */
export function watermarkEnabled(prod: boolean, env = process.env): boolean {
  return prod && env.PREVIEW_SERVER !== '1' && env.WATERMARK !== '0';
}

const pending = new Map<string, Promise<boolean>>();

async function exists(path: string): Promise<boolean> {
  try {
    return (await stat(path)).size > 0;
  } catch {
    return false;
  }
}

async function generate(
  id: string,
  dir: string,
  fetchOriginal: (id: string) => Promise<Uint8Array>,
): Promise<boolean> {
  const targets = WATERMARK_WIDTHS.map((w) => ({ w, path: join(dir, watermarkFileName(id, w)) }));
  const missing = [];
  for (const t of targets) if (!(await exists(t.path))) missing.push(t);
  if (!missing.length) return true;

  const { default: sharp } = await import('sharp');
  sharp.concurrency(1); // máy chủ nhà yếu (J1900): xử lý tuần tự, đỡ ngốn RAM/CPU khi build
  const original = await fetchOriginal(id);
  await mkdir(dir, { recursive: true });
  for (const { w, path } of missing) {
    const { data, info } = await sharp(original, { limitInputPixels: 120_000_000 })
      .rotate()
      .resize({ width: w, withoutEnlargement: true })
      .toBuffer({ resolveWithObject: true });
    const out = await sharp(data)
      .composite([{ input: Buffer.from(watermarkSvg(info.width, info.height)), top: 0, left: 0 }])
      .webp({ quality: 80 })
      .toBuffer();
    // Ghi tạm rồi đổi tên: build bị ngắt giữa chừng không để lại file dở trong cache.
    const tmp = `${path}.${process.pid}.tmp`;
    await writeFile(tmp, out);
    await rename(tmp, path);
  }
  return true;
}

/**
 * Bảo đảm cache có đủ các cỡ đã đóng watermark của ảnh `id`. Trả false nếu không làm được (log cảnh báo, không ném lỗi)
 * → caller giữ URL Directus cho ảnh đó. Gọi lặp cho cùng ảnh trong một lần build chỉ xử lý một lần.
 */
export function ensureWatermarked(
  id: string,
  fetchOriginal: (id: string) => Promise<Uint8Array>,
  dir = watermarkCacheDir(),
): Promise<boolean> {
  const key = `${dir}\0${id}`;
  let p = pending.get(key);
  if (!p) {
    p = generate(id, dir, fetchOriginal).catch((e) => {
      console.warn(`[watermark] bỏ qua ảnh ${id}: ${(e as Error).message}`);
      return false;
    });
    pending.set(key, p);
  }
  return p;
}

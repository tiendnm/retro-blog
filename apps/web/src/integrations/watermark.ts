// Integration Astro: bước cuối build chép các ảnh đã đóng watermark (cache, xem lib/watermark-build.ts) mà trang/RSS
// thực sự tham chiếu vào dist/_astro/wm/. Chỉ chép file được dùng → dist không phình theo cache; thiếu file là lỗi build
// (trang sẽ trỏ tới ảnh không tồn tại), không âm thầm bỏ qua.
import { copyFile, mkdir, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { WATERMARK_DIR, referencedWatermarkFiles } from '../lib/watermark';
import { watermarkCacheDir } from '../lib/watermark-build';

async function* pages(dir: string): AsyncGenerator<string> {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* pages(p);
    else if (/\.(html|xml)$/.test(e.name)) yield p;
  }
}

export default function watermark(): AstroIntegration {
  return {
    name: 'retro-watermark',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const files = new Set<string>();
        for await (const p of pages(out)) {
          for (const f of referencedWatermarkFiles(await readFile(p, 'utf8'))) files.add(f);
        }
        if (!files.size) return;
        const cache = watermarkCacheDir();
        const target = join(out, WATERMARK_DIR);
        await mkdir(target, { recursive: true });
        for (const f of files) await copyFile(join(cache, f), join(target, f));
        logger.info(`đã chép ${files.size} ảnh đóng watermark vào /${WATERMARK_DIR}`);
      },
    },
  };
}

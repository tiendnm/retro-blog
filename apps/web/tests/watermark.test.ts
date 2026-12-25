import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bodyImageAssetIds, optimizeBodyImages } from '../src/lib/rewrite-assets';
import {
  FULL_WIDTH,
  WATERMARK_TEXT,
  WATERMARK_WIDTHS,
  cellSize,
  pixelRuns,
  referencedWatermarkFiles,
  watermarkFileName,
  watermarkSvg,
  watermarkUrl,
} from '../src/lib/watermark';
import { ensureWatermarked, watermarkCacheDir, watermarkEnabled } from '../src/lib/watermark-build';

const ID = '0395f0bc-28db-418e-8373-c837862669e7';
const ID2 = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

// Windows: libvips giữ file đã đọc trong cache → không xoá được thư mục tạm (EBUSY).
sharp.cache(false);

describe('watermark — font pixel & SVG', () => {
  it('trải đủ chữ, bỏ ký tự không có trong font', () => {
    const { cols, rows, runs } = pixelRuns(WATERMARK_TEXT);
    expect(rows).toBe(7);
    expect(cols).toBeGreaterThan(80);
    expect(runs.length).toBeGreaterThan(0);
    expect(pixelRuns('r?r').cols).toBe(pixelRuns('rr').cols);
  });

  it('cỡ ô tối thiểu 2px, tăng theo bề rộng ảnh', () => {
    expect(cellSize(300)).toBe(2);
    expect(cellSize(2000)).toBeGreaterThan(cellSize(960));
  });

  it('SVG cùng kích thước ảnh, chữ nằm góc phải-dưới', () => {
    const svg = watermarkSvg(960, 720);
    expect(svg).toContain('width="960" height="720"');
    expect(svg).toContain('fill="#fff"');
    const xs = [...svg.matchAll(/M(\d+) (\d+)/g)].map((m) => Number(m[1]));
    expect(Math.min(...xs)).toBeGreaterThan(960 / 2);
  });

  it('ảnh quá nhỏ → SVG rỗng (không đè chữ lên toàn ảnh)', () => {
    expect(watermarkSvg(120, 80)).not.toContain('<path');
  });
});

describe('watermark — URL & tham chiếu', () => {
  it('tên file chứa id, cỡ và phiên bản; URL dưới /_astro/wm', () => {
    expect(watermarkFileName(ID.toUpperCase(), 640)).toBe(`${ID}-640.v1.webp`);
    expect(watermarkUrl(ID, 960)).toBe(`/_astro/wm/${ID}-960.v1.webp`);
  });

  it('tìm file được HTML/RSS tham chiếu (cả URL tuyệt đối), không trùng', () => {
    const html = `<img src="/_astro/wm/${ID}-960.v1.webp" srcset="/_astro/wm/${ID}-640.v1.webp 640w, https://x.vn/_astro/wm/${ID}-960.v1.webp 960w">`;
    expect(referencedWatermarkFiles(html).sort()).toEqual([
      `${ID}-640.v1.webp`,
      `${ID}-960.v1.webp`,
    ]);
  });
});

describe('optimizeBodyImages — URL thay thế (watermark)', () => {
  const body = `<p><img src="https://cms.x/assets/${ID}?width=4000&amp;height=3000" alt="a"></p><img src="https://cms.x/assets/${ID2}" alt="b">`;

  it('liệt kê id ảnh asset trong body', () => {
    expect(bodyImageAssetIds(body)).toEqual([ID, ID2]);
  });

  it('ảnh có bản watermark dùng URL site + data-full; ảnh khác giữ transform Directus', () => {
    const out = optimizeBodyImages(body, undefined, {
      variantUrl: (id, w) => (id === ID ? watermarkUrl(id, w) : null),
      fullWidth: FULL_WIDTH,
    });
    const [first, second] = out.match(/<img[^>]*>/g) ?? [];
    expect(first).toContain(`src="/_astro/wm/${ID}-960.v1.webp"`);
    expect(first).toContain(`/_astro/wm/${ID}-1600.v1.webp 1600w`);
    expect(first).toContain(`data-full="/_astro/wm/${ID}-2000.v1.webp"`);
    expect(first).toContain('width="4000" height="3000"');
    expect(first).not.toContain('cms.x');
    expect(second).toContain(`https://cms.x/assets/${ID2}?width=960`);
    expect(second).not.toContain('data-full');
  });

  it('không truyền tuỳ chọn → hành vi cũ', () => {
    expect(optimizeBodyImages(body)).not.toContain('/_astro/wm/');
  });
});

describe('watermark-build', () => {
  let dir: string | undefined;
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it('bật chỉ khi build production site công khai', () => {
    expect(watermarkEnabled(true, {})).toBe(true);
    expect(watermarkEnabled(false, {})).toBe(false);
    expect(watermarkEnabled(true, { PREVIEW_SERVER: '1' })).toBe(false);
    expect(watermarkEnabled(true, { WATERMARK: '0' })).toBe(false);
  });

  it('thư mục cache: biến môi trường > /out > node_modules/.cache', () => {
    expect(watermarkCacheDir({ WATERMARK_CACHE_DIR: '/c' }, true)).toBe('/c');
    expect(watermarkCacheDir({}, true)).toBe('/out/.cache/watermark');
    expect(watermarkCacheDir({}, false)).toMatch(/node_modules[\\/]\.cache[\\/]watermark$/);
  });

  it('sinh đủ các cỡ webp có watermark, tải gốc một lần, lần sau dùng cache', async () => {
    dir = await mkdtemp(join(tmpdir(), 'wm-'));
    const original = await sharp({
      create: { width: 2400, height: 1600, channels: 3, background: '#808080' },
    })
      .jpeg()
      .toBuffer();
    const fetchOriginal = vi.fn(async () => new Uint8Array(original));

    expect(await ensureWatermarked(ID, fetchOriginal, dir)).toBe(true);
    expect(fetchOriginal).toHaveBeenCalledTimes(1);
    const files = (await readdir(dir)).sort();
    expect(files).toEqual(WATERMARK_WIDTHS.map((w) => watermarkFileName(ID, w)).sort());

    const meta = await sharp(join(dir, watermarkFileName(ID, 960))).metadata();
    expect(meta).toMatchObject({ format: 'webp', width: 960, height: 640 });
    // Góc phải-dưới có điểm sáng hơn nền xám (chữ trắng), góc trái-trên giữ nguyên.
    const { data, info } = await sharp(join(dir, watermarkFileName(ID, 960)))
      .raw()
      .toBuffer({ resolveWithObject: true });
    const px = (x: number, y: number) => data[(y * info.width + x) * info.channels];
    let brightest = 0;
    for (let y = info.height - 60; y < info.height; y++)
      for (let x = info.width - 260; x < info.width; x++) brightest = Math.max(brightest, px(x, y));
    expect(brightest).toBeGreaterThan(170);
    expect(px(10, 10)).toBeLessThan(140);

    // Bản lớn cho lightbox.
    expect((await sharp(join(dir, watermarkFileName(ID, FULL_WIDTH))).metadata()).width).toBe(2000);

    // Cache: thư mục mới cho cùng id → tải lại; cùng thư mục → không.
    expect(await ensureWatermarked(ID, fetchOriginal, dir)).toBe(true);
    expect(fetchOriginal).toHaveBeenCalledTimes(1);
  });

  it('lỗi tải ảnh → false, không ném lỗi', async () => {
    dir = await mkdtemp(join(tmpdir(), 'wm-'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const ok = await ensureWatermarked(
      ID2,
      async () => {
        throw new Error('503');
      },
      dir,
    );
    expect(ok).toBe(false);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

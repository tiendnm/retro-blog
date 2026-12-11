import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadClient, mockFetch } from './helpers';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('cặp bản dịch (ADR-0018)', () => {
  it('ghép bài tiếng Anh với bản gốc tiếng Việt theo translation_of', async () => {
    const { buildTranslationPairs } = await loadClient();
    const pairs = buildTranslationPairs([
      { id: 'v1', slug: 'dan-486', language: 'vi', translationOf: null },
      { id: 'e1', slug: 'woodgrain-486', language: 'en', translationOf: 'v1' },
      { id: 'v2', slug: 'chua-dich', language: 'vi', translationOf: null },
      // Bản gốc không đọc được (chưa xuất bản) → không ghép.
      { id: 'e2', slug: 'orphan', language: 'en', translationOf: 'v9' },
      // translation_of trỏ vào bài tiếng Anh khác → không hợp lệ.
      { id: 'e3', slug: 'bad', language: 'en', translationOf: 'e1' },
    ]);
    expect(pairs.get('v1')).toEqual({ language: 'en', slug: 'woodgrain-486' });
    expect(pairs.get('e1')).toEqual({ language: 'vi', slug: 'dan-486' });
    expect(pairs.has('v2')).toBe(false);
    expect(pairs.has('e2')).toBe(false);
    expect(pairs.has('e3')).toBe(false);
  });

  it('getPostBySlug: trả bản dịch; locale lọc đúng ngôn ngữ', async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              { id: 'e1', title: 'T', slug: 'woodgrain-486', language: 'en', translation_of: 'v1' },
            ],
          }),
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              { id: 'v1', slug: 'dan-486', language: 'vi', translation_of: null },
              { id: 'e1', slug: 'woodgrain-486', language: 'en', translation_of: 'v1' },
            ],
          }),
        ),
      );
    vi.stubGlobal('fetch', f);
    const { getPostBySlug } = await loadClient();
    const p = await getPostBySlug('woodgrain-486', 'en');
    expect(p?.language).toBe('en');
    expect(p?.translation).toEqual({ language: 'vi', slug: 'dan-486' });
    expect(String(f.mock.calls[0][0])).toContain('filter[language][_eq]=en');
  });

  it('getPageBySlug: trang tiếng Anh ghép với trang tiếng Việt (hreflang cho /en/about)', async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              { id: 'pe', title: 'About', slug: 'about', language: 'en', translation_of: 'pv' },
            ],
          }),
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              { id: 'pv', slug: 'gioi-thieu', language: 'vi', translation_of: null },
              { id: 'pe', slug: 'about', language: 'en', translation_of: 'pv' },
            ],
          }),
        ),
      );
    vi.stubGlobal('fetch', f);
    const { getPageBySlug } = await loadClient();
    const p = await getPageBySlug('about', 'en');
    expect(p?.translation).toEqual({ language: 'vi', slug: 'gioi-thieu' });
    expect(String(f.mock.calls[1][0])).toContain(
      '/items/pages?fields=id,slug,language,translation_of',
    );
  });

  it('getPostBySlug không truyền locale (máy chủ xem trước) → không lọc ngôn ngữ', async () => {
    const f = mockFetch({ data: [] });
    const { getPostBySlug } = await loadClient();
    await getPostBySlug('x');
    expect(String(f.mock.calls[0][0])).not.toContain('filter[language]');
  });
});

describe('tên/mô tả theo ngôn ngữ', () => {
  const RAW = {
    id: 'p1',
    title: 'T',
    slug: 't',
    language: 'en',
    category: { name: 'Phần cứng', name_en: 'Hardware', slug: 'phan-cung' },
    tags: [
      { tags_id: { name: 'máy-486', name_en: '486-pc', slug: 'may-486' } },
      { tags_id: { name: 'dos', name_en: null, slug: 'dos' } },
    ],
  };

  it('bài tiếng Anh dùng name_en, trống thì tên gốc', async () => {
    mockFetch({ data: [RAW], meta: { filter_count: 1 } });
    const { listPublishedPosts } = await loadClient();
    const [item] = (await listPublishedPosts({ locale: 'en' })).items;
    expect(item.category).toEqual({ name: 'Hardware', slug: 'phan-cung' });
    expect(item.tags).toEqual([
      { name: '486-pc', slug: 'may-486' },
      { name: 'dos', slug: 'dos' },
    ]);
  });

  it('bài tiếng Việt bỏ qua name_en', async () => {
    mockFetch({ data: [{ ...RAW, language: 'vi' }], meta: { filter_count: 1 } });
    const { listPublishedPosts } = await loadClient();
    const [item] = (await listPublishedPosts()).items;
    expect(item.category?.name).toBe('Phần cứng');
    expect(item.language).toBe('vi');
  });

  it('thiếu trường language (schema cũ) → coi là tiếng Việt', async () => {
    mockFetch({ data: [{ id: 'p', title: 'T', slug: 't' }], meta: { filter_count: 1 } });
    const { listPublishedPosts } = await loadClient();
    expect((await listPublishedPosts()).items[0].language).toBe('vi');
  });

  it('listCategoryInfos tiếng Anh: tên/mô tả dịch, sắp theo tên tiếng Anh, đếm bài tiếng Anh', async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              {
                name: 'Build Log',
                slug: 'build-log',
                description: 'Nhật ký',
                description_en: 'Logs',
              },
              {
                name: 'Phần cứng',
                name_en: 'Hardware',
                slug: 'phan-cung',
                description: 'Linh kiện',
              },
            ],
          }),
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [{ category: { slug: 'phan-cung' } }] })),
      );
    vi.stubGlobal('fetch', f);
    const { listCategoryInfos } = await loadClient();
    expect(await listCategoryInfos('en')).toEqual([
      { name: 'Build Log', slug: 'build-log', description: 'Logs', count: 0 },
      { name: 'Hardware', slug: 'phan-cung', description: 'Linh kiện', count: 1 },
    ]);
    expect(String(f.mock.calls[1][0])).toContain('filter[language][_eq]=en');
  });

  it('site_settings tiếng Anh: trường *_en, trống → chữ mặc định tiếng Anh', async () => {
    const f = mockFetch({
      data: { site_name: 'Retro', description: 'Mô tả', footer_text: 'Chân' },
    });
    const { getSiteSettings } = await loadClient();
    const s = await getSiteSettings('en');
    expect(s.description).toMatch(/^Hardware, software/);
    expect(s.footerText).toMatch(/a logbook of computers/);
    expect(String(f.mock.calls[0][0])).toContain('description_en,footer_text_en');
  });

  it('site_settings tiếng Việt không xin trường *_en', async () => {
    const f = mockFetch({ data: { site_name: 'Retro' } });
    const { getSiteSettings } = await loadClient();
    await getSiteSettings();
    expect(String(f.mock.calls[0][0])).not.toContain('_en');
  });
});

describe('SEO song ngữ (hàm thuần)', async () => {
  const { buildPostJsonLd, buildWebSiteJsonLd } = await import('../src/lib/json-ld');
  const { buildRss } = await import('../src/lib/rss');
  const { buildSitemapXml } = await import('../src/lib/sitemap');
  const { buildSearchIndex } = await import('../src/lib/search-index');
  const post = {
    id: 'e1',
    title: 'Woodgrain 486',
    slug: 'woodgrain-486',
    language: 'en' as const,
    translation: { language: 'vi' as const, slug: 'dan-486' },
    excerpt: null,
    body: '<p>Hi</p>',
    publishedAt: '2026-12-09T00:00:00Z',
    author: { name: 'Tien', slug: 'tien', avatar: null },
    category: null,
    cover: null,
    tags: [],
  };

  it('JSON-LD bản dịch: inLanguage en, translationOfWork, link tác giả /en', () => {
    const ld = buildPostJsonLd(post, {
      site: new URL('https://x.test'),
      siteName: 'S',
      imageAbs: 'https://x.test/i.png',
      pageUrl: 'https://x.test/en/posts/woodgrain-486',
      translationUrl: 'https://x.test/posts/dan-486',
    });
    expect(ld.inLanguage).toBe('en');
    expect(ld).toMatchObject({
      translationOfWork: { '@id': 'https://x.test/posts/dan-486' },
      author: { url: 'https://x.test/en/author/tien' },
    });
    expect(ld).not.toHaveProperty('workTranslation');
    expect(buildWebSiteJsonLd('S', 'https://x.test/en', null, 'en').inLanguage).toBe('en');
  });

  it('RSS tiếng Anh: language en, link /en/posts, self /en/rss.xml', () => {
    const xml = buildRss({ base: 'https://x.test', name: 'S', description: 'D', locale: 'en' }, [
      post,
    ]);
    expect(xml).toContain('<language>en</language>');
    expect(xml).toContain('<link>https://x.test/en/</link>');
    expect(xml).toContain('<link>https://x.test/en/posts/woodgrain-486</link>');
    expect(xml).toContain('href="https://x.test/en/rss.xml"');
    expect(xml).toContain('Content licensed under');
  });

  it('sitemap: xhtml:link chỉ khi có alternate', () => {
    expect(buildSitemapXml([{ loc: 'https://x.test/' }])).not.toContain('xmlns:xhtml');
    const xml = buildSitemapXml([
      {
        loc: 'https://x.test/',
        alternates: [
          { hreflang: 'vi', href: 'https://x.test/' },
          { hreflang: 'en', href: 'https://x.test/en' },
        ],
      },
    ]);
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain('<xhtml:link rel="alternate" hreflang="en" href="https://x.test/en"/>');
  });

  it('chỉ mục tìm kiếm tiếng Anh trỏ /en/posts', () => {
    const [e] = buildSearchIndex(
      [
        {
          title: 'T',
          slug: 's',
          excerpt: null,
          body: null,
          publishedAt: null,
          categoryName: null,
          tagNames: [],
        },
      ],
      'en',
    );
    expect(e.u).toBe('/en/posts/s');
  });
});

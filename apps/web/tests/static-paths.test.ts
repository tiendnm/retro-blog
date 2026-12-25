import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as directus from '../src/lib/directus';
import {
  archiveMonthPaths,
  categoryPagePaths,
  latestPagePaths,
  postPaths,
} from '../src/lib/static-paths';

vi.mock('../src/lib/directus');

/** Kết quả danh sách giả: chỉ pageInfo là quan trọng với việc dựng route. */
const listing = (total: number) => ({
  items: [],
  pageInfo: { total, page: 1, pageSize: 10, hasMore: total > 10 },
});

beforeEach(() => {
  vi.resetAllMocks();
});

describe('static paths', () => {
  it('/page/N bắt đầu từ 2; vừa một trang thì không có route', async () => {
    vi.mocked(directus.listPublishedPosts).mockResolvedValue(listing(21));
    expect((await latestPagePaths('vi')).map((p) => p.params.page)).toEqual(['2', '3']);
    vi.mocked(directus.listPublishedPosts).mockResolvedValue(listing(10));
    expect(await latestPagePaths('vi')).toEqual([]);
  });

  it('phân trang chuyên mục: bỏ chuyên mục một trang, tên rơi về slug', async () => {
    vi.mocked(directus.getAllCategorySlugs).mockResolvedValue(['it', 'nhieu']);
    vi.mocked(directus.listPostsByCategory).mockImplementation(async (slug) =>
      listing(slug === 'nhieu' ? 11 : 3),
    );
    vi.mocked(directus.getCategoryBySlug).mockResolvedValue(null);
    const paths = await categoryPagePaths('en');
    expect(paths.map((p) => p.params)).toEqual([{ slug: 'nhieu', page: '2' }]);
    expect(paths[0].props.categoryName).toBe('nhieu');
  });

  it('tháng lưu trữ đệm 2 chữ số', async () => {
    vi.mocked(directus.getArchiveMonths).mockResolvedValue([{ year: 2026, month: 3, count: 1 }]);
    expect((await archiveMonthPaths('vi'))[0].params).toEqual({ year: '2026', month: '03' });
  });

  it('bài: route thật không chuyển hướng, slug cũ trỏ sang slug mới', async () => {
    vi.mocked(directus.getAllPublishedPostSlugs).mockResolvedValue(['moi']);
    vi.mocked(directus.getPostSlugRedirects).mockResolvedValue([{ from: 'cu', to: 'moi' }]);
    expect(await postPaths('vi')).toEqual([
      { params: { slug: 'moi' }, props: { redirectTo: null } },
      { params: { slug: 'cu' }, props: { redirectTo: 'moi' } },
    ]);
  });
});

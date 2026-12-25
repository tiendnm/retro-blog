// Chữ giao diện tiếng Việt (ngôn ngữ mặc định). Nguồn sự thật cho KHÓA: en.ts phải có đúng bộ khóa và chữ ký này
// (kiểu `Messages` dẫn xuất từ đây). Chỉ chữ cố định của giao diện; nội dung bài/chuyên mục/trang lấy từ CMS.
// Không import gì ngoài kiểu: file này được nạp lúc build (SSG), không đóng gói vào JS phía trình duyệt.

export const vi = {
  // Layout / khung trang
  skipLink: 'Bỏ qua tới nội dung',
  toTop: 'Lên đầu trang',
  navLabel: 'Điều hướng chính',
  navHome: 'Trang chủ',
  navCategories: 'Chuyên mục',
  navArchive: 'Lưu trữ',
  navSearch: 'Tìm kiếm',
  navMenu: 'Menu',
  themeDark: 'Tối',
  // Nút chuyển ngôn ngữ: chữ viết bằng NGÔN NGỮ ĐÍCH (vi.ts là chữ hiện trên trang tiếng Anh để về tiếng Việt).
  langShort: 'VI',
  langSwitchLabel: 'Đọc bằng tiếng Việt',
  readInThisLanguage: 'Đọc bản tiếng Việt',
  footerCategoriesLabel: 'Chuyên mục (chân trang)',
  footerCategories: 'Chuyên mục',
  footerLinksLabel: 'Liên kết (chân trang)',
  footerLinks: 'Liên kết',
  footerArchive: 'Lưu trữ',
  licenseBefore: 'Bài viết và ảnh trên blog theo giấy phép',
  licenseAfter: ': cứ chia sẻ, nhớ ghi nguồn kèm link bài gốc, không dùng vào mục đích thương mại.',

  // Danh sách bài
  latestPosts: 'Bài viết mới nhất',
  latestLeadLabel: 'Bài mới nhất',
  latestColumn: 'Mới đăng',
  aboutBlog: 'Về blog',
  olderPosts: 'Bài trước đó',
  categoriesLabel: 'Chuyên mục',
  allCategories: 'Tất cả',
  postCount: (n: number) => `${n} bài`,
  noPostsYet: 'Chưa có bài',
  readMore: 'Đọc tiếp →',
  tagsLabel: 'Thẻ',
  paginationLabel: 'Phân trang',
  prevPage: '← Trước',
  nextPage: 'Sau →',
  pageN: (n: number) => `Trang ${n}`,

  // Trang bài viết
  previewBanner: 'Bản xem trước — có thể là bài nháp, chưa xuất bản.',
  byAuthor: 'Bởi',
  minutesRead: (n: number) => `${n} phút đọc`,
  updatedOn: (date: string) => `cập nhật ${date}`,
  toc: 'Mục lục',
  copyLink: 'Sao chép liên kết',
  relatedPosts: 'Bài liên quan',

  // Tiêu đề / mô tả trang
  homeTitle: (site: string) => `${site} — Bài viết mới nhất`,
  noPublishedPosts: 'Chưa có bài viết nào được xuất bản.',
  latestPagedTitle: (page: number, site: string) => `Bài viết mới nhất — Trang ${page} — ${site}`,
  latestPagedDesc: (page: number, site: string) =>
    `Bài viết mới nhất trên ${site} — Trang ${page}.`,
  categoriesTitle: (site: string) => `Chuyên mục — ${site}`,
  categoriesDesc: (site: string) => `Các chuyên mục của ${site}.`,
  noCategories: 'Chưa có chuyên mục nào.',
  categoryHeading: (name: string) => `Chuyên mục: ${name}`,
  categoryDesc: (name: string, site: string) =>
    `Các bài viết thuộc chuyên mục ${name} trên ${site}.`,
  categoryPagedTitle: (name: string, page: number, site: string) =>
    `${name} — Trang ${page} — ${site}`,
  categoryPagedDesc: (name: string, page: number, site: string) =>
    `Các bài viết thuộc chuyên mục ${name} trên ${site} — Trang ${page}.`,
  categoryEmpty: 'Chưa có bài viết trong chuyên mục này.',
  tagsTitle: (site: string) => `Thẻ — ${site}`,
  tagsDesc: (site: string) => `Mọi thẻ trên ${site}.`,
  tagHeading: (name: string) => `Thẻ: #${name}`,
  tagDesc: (name: string, site: string) => `Các bài viết gắn thẻ ${name} trên ${site}.`,
  tagPagedTitle: (name: string, page: number, site: string) => `#${name} — Trang ${page} — ${site}`,
  tagPagedDesc: (name: string, page: number, site: string) =>
    `Các bài viết gắn thẻ ${name} trên ${site} — Trang ${page}.`,
  tagEmpty: 'Chưa có bài viết nào gắn thẻ này.',
  authorHeading: (name: string) => `Tác giả: ${name}`,
  authorDesc: (name: string, site: string) => `Các bài viết của ${name} trên ${site}.`,
  authorPagedTitle: (name: string, page: number, site: string) =>
    `${name} — Trang ${page} — ${site}`,
  authorPagedDesc: (name: string, page: number, site: string) =>
    `Các bài viết của ${name} trên ${site} — Trang ${page}.`,
  authorEmpty: 'Tác giả này chưa có bài viết nào.',
  authorPostCount: (n: number) => `${n} bài viết`,
  archiveTitle: (site: string) => `Lưu trữ — ${site}`,
  archiveDesc: (site: string) => `Toàn bộ bài viết trên ${site}, sắp theo tháng.`,
  archiveHeading: 'Lưu trữ',
  archiveBack: '← Lưu trữ',
  archiveMonthTitle: (label: string, site: string) => `${label} — Lưu trữ — ${site}`,
  archiveMonthDesc: (label: string, site: string) =>
    `Các bài viết đăng trong ${label.toLowerCase()} trên ${site}.`,
  archiveMonthEmpty: 'Không có bài viết nào trong tháng này.',
  notFoundTitle: (site: string) => `404 — Không tìm thấy — ${site}`,
  notFoundDesc: 'Trang bạn tìm không tồn tại.',
  notFoundHeading: 'Không tìm thấy trang',
  notFoundMsg: 'Liên kết có thể đã cũ, bị gõ sai, hoặc bài viết chưa được xuất bản.',
  backHome: '← Về trang chủ',
  searchTitle: (site: string) => `Tìm kiếm — ${site}`,
  searchDesc: (site: string) => `Tìm bài viết trên ${site}.`,
  searchHeading: 'Tìm kiếm',
  searchLabel: 'Từ khoá',
  searchPlaceholder: 'vd: pentium 4, bo mạch chủ…',
  searchSubmit: 'Tìm',
  searchNoJs: 'Tìm kiếm cần bật JavaScript.',
};

export type Messages = typeof vi;

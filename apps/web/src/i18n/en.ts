// UI strings in English. Keys and signatures must match vi.ts (enforced by the `Messages` type).
import type { Messages } from './vi';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const en: Messages = {
  // Layout
  skipLink: 'Skip to content',
  toTop: 'Back to top',
  navLabel: 'Main navigation',
  navHome: 'Home',
  navCategories: 'Categories',
  navArchive: 'Archive',
  navSearch: 'Search',
  navMenu: 'Menu',
  themeDark: 'Dark',
  langShort: 'EN',
  langSwitchLabel: 'Read in English',
  readInThisLanguage: 'Also available in English',
  footerCategoriesLabel: 'Categories (footer)',
  footerCategories: 'Categories',
  footerLinksLabel: 'Links (footer)',
  footerLinks: 'Links',
  footerArchive: 'Archive',
  licenseBefore: 'Posts and photos on this blog are licensed under',
  licenseAfter:
    ': feel free to share, credit the source with a link to the original post, no commercial use.',

  // Post lists
  latestPosts: 'Latest posts',
  latestLeadLabel: 'Newest post',
  latestColumn: 'Just posted',
  aboutBlog: 'About this blog',
  olderPosts: 'Earlier posts',
  categoriesLabel: 'Categories',
  allCategories: 'All',
  postCount: (n: number) => plural(n, 'post', 'posts'),
  noPostsYet: 'No posts yet',
  readMore: 'Read more →',
  tagsLabel: 'Tags',
  paginationLabel: 'Pagination',
  prevPage: '← Previous',
  nextPage: 'Next →',
  pageN: (n: number) => `Page ${n}`,

  // Post page
  previewBanner: 'Preview — this may be an unpublished draft.',
  byAuthor: 'By',
  minutesRead: (n: number) => `${n} min read`,
  updatedOn: (date: string) => `updated ${date}`,
  toc: 'Contents',
  copyLink: 'Copy link',
  relatedPosts: 'Related posts',

  // Page titles / descriptions
  homeTitle: (site: string) => `${site} — Latest posts`,
  noPublishedPosts: 'No posts have been published yet.',
  latestPagedTitle: (page: number, site: string) => `Latest posts — Page ${page} — ${site}`,
  latestPagedDesc: (page: number, site: string) => `Latest posts on ${site} — Page ${page}.`,
  categoriesTitle: (site: string) => `Categories — ${site}`,
  categoriesDesc: (site: string) => `All categories on ${site}.`,
  noCategories: 'No categories yet.',
  categoryHeading: (name: string) => `Category: ${name}`,
  categoryDesc: (name: string, site: string) => `Posts in the ${name} category on ${site}.`,
  categoryPagedTitle: (name: string, page: number, site: string) =>
    `${name} — Page ${page} — ${site}`,
  categoryPagedDesc: (name: string, page: number, site: string) =>
    `Posts in the ${name} category on ${site} — Page ${page}.`,
  categoryEmpty: 'No posts in this category yet.',
  tagHeading: (name: string) => `Tag: #${name}`,
  tagDesc: (name: string, site: string) => `Posts tagged ${name} on ${site}.`,
  tagPagedTitle: (name: string, page: number, site: string) => `#${name} — Page ${page} — ${site}`,
  tagPagedDesc: (name: string, page: number, site: string) =>
    `Posts tagged ${name} on ${site} — Page ${page}.`,
  tagEmpty: 'No posts with this tag yet.',
  authorHeading: (name: string) => `Author: ${name}`,
  authorDesc: (name: string, site: string) => `Posts by ${name} on ${site}.`,
  authorPagedTitle: (name: string, page: number, site: string) =>
    `${name} — Page ${page} — ${site}`,
  authorPagedDesc: (name: string, page: number, site: string) =>
    `Posts by ${name} on ${site} — Page ${page}.`,
  authorEmpty: 'This author has not published any posts yet.',
  authorPostCount: (n: number) => plural(n, 'post', 'posts'),
  archiveTitle: (site: string) => `Archive — ${site}`,
  archiveDesc: (site: string) => `Every post on ${site}, by month.`,
  archiveHeading: 'Archive',
  archiveBack: '← Archive',
  archiveMonthTitle: (label: string, site: string) => `${label} — Archive — ${site}`,
  archiveMonthDesc: (label: string, site: string) => `Posts published in ${label} on ${site}.`,
  archiveMonthEmpty: 'No posts this month.',
  notFoundTitle: (site: string) => `404 — Not found — ${site}`,
  notFoundDesc: 'The page you are looking for does not exist.',
  notFoundHeading: 'Page not found',
  notFoundMsg: 'The link may be outdated or mistyped, or the post has not been published yet.',
  backHome: '← Back to home',
  searchTitle: (site: string) => `Search — ${site}`,
  searchDesc: (site: string) => `Search posts on ${site}.`,
  searchHeading: 'Search',
  searchLabel: 'Keywords',
  searchPlaceholder: 'e.g. pentium 4, motherboard…',
  searchSubmit: 'Search',
  searchNoJs: 'Search needs JavaScript enabled.',
};

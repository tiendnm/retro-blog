// Feed chuyên mục tiếng Anh (ADR-0018): cùng endpoint, ngôn ngữ suy ra từ đường dẫn.
import { categoryPaths } from '../../../../lib/static-paths';

export { GET } from '../../../category/[slug]/rss.xml.ts';
export const getStaticPaths = () => categoryPaths('en');

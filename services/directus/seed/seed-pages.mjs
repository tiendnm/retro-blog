// ============================================================================
// Retro Blog — SEED TRANG TĨNH (Giới thiệu, Liên hệ, Chính sách riêng tư).
// Tạo trang trong collection `pages` NẾU CHƯA CÓ (theo slug). KHÔNG BAO GIỜ ghi đè trang đã có:
// sau lần chạy đầu, nội dung do Editor sửa trong Directus Admin. Chạy lại bao nhiêu lần cũng an toàn.
//
// Chạy sau khi schema + permissions đã áp:  pnpm seed:pages
// Prod: chạy trong container/host có ADMIN_EMAIL, ADMIN_PASSWORD, DIRECTUS_URL.
// Dùng Node (đọc source UTF-8 chuẩn — tránh shell Windows làm hỏng tiếng Việt).
// ============================================================================
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.DIRECTUS_URL ?? 'http://localhost:8055';

let env = '';
try { env = readFileSync(resolve(HERE, '../../../.env'), 'utf8'); } catch { /* dùng process.env */ }
const pick = (k) =>
  process.env[k] ?? (env.match(new RegExp('^' + k + '=(.*)$', 'm')) || [])[1]?.trim();
const ADMIN_EMAIL = pick('ADMIN_EMAIL');
const ADMIN_PASSWORD = pick('ADMIN_PASSWORD');
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Thiếu ADMIN_EMAIL/ADMIN_PASSWORD.');
  process.exit(1);
}

const login = await fetch(`${BASE}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
}).then((r) => r.json());
const TOKEN = login?.data?.access_token;
if (!TOKEN) {
  console.error('Đăng nhập admin thất bại.');
  process.exit(1);
}
const api = async (method, path, body) => {
  const r = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${text}`);
  return text ? JSON.parse(text) : {};
};

const PAGES = [
  {
    slug: 'gioi-thieu',
    title: 'Giới thiệu',
    sort: 1,
    description:
      'Blog của Đỗ Ngọc Minh Tiến về máy tính một thời: sưu tầm, thử nghiệm phần cứng và phần mềm từ Pentium 4 trở về trước.',
    body: `
<p>Xin chào, mình là <strong>Đỗ Ngọc Minh Tiến</strong>, sống ở TP. Hồ Chí Minh. Đây là nhật ký của mình về những chiếc máy tính một thời.</p>

<h2>Blog này viết về gì</h2>
<p>Từ đầu năm 2025, mình bắt đầu sưu tầm và chơi lại máy tính cũ. Hiện mình tập trung vào các máy từ <strong>Pentium 4 trở về trước</strong>. Mục tiêu không chỉ là giữ cho máy còn chạy, mà là <strong>trải nghiệm phần cứng và phần mềm của cùng một thời</strong>: cắm đúng card, cài đúng hệ điều hành, chạy đúng trò chơi và chương trình mà người dùng thuở đó từng dùng.</p>

<p>Trên blog, mình ghi lại:</p>
<ul>
  <li>phần cứng: bo mạch chủ, vi xử lý, card đồ họa, card âm thanh, ổ đĩa và những lần sửa chữa;</li>
  <li>phần mềm: hệ điều hành, trình điều khiển, ứng dụng và trò chơi đời đầu;</li>
  <li>lập trình và kiến thức nền tảng của thời đó;</li>
  <li>vài câu chuyện lịch sử đi kèm mỗi chiếc máy.</li>
</ul>

<h2>Về cách viết</h2>
<p>Mọi số đo, ảnh chụp và ghi chú đều đến từ chính những chiếc máy mình đang có, nên mỗi bài sẽ nói rõ cấu hình và điều kiện đo. Nếu bạn thấy mình sai chỗ nào, hoặc có máy, linh kiện, phần mềm muốn mình thử, hãy <a href="/lien-he">liên hệ</a> với mình.</p>
`,
  },
  {
    slug: 'lien-he',
    title: 'Liên hệ',
    sort: 2,
    description: 'Cách liên hệ với tác giả Retro Blog: góp ý, sửa lỗi, trao đổi về máy tính một thời.',
    body: `
<p>Mình rất vui khi nhận được góp ý, chỉnh sửa hoặc câu chuyện về những chiếc máy tính một thời của bạn.</p>

<h2>Email</h2>
<p><a href="mailto:tien.dnm@outlook.com">tien.dnm@outlook.com</a></p>

<p>Bạn có thể viết cho mình về:</p>
<ul>
  <li>lỗi hoặc điểm chưa chính xác trong một bài viết;</li>
  <li>máy, linh kiện hoặc phần mềm bạn muốn mình thử và ghi lại;</li>
  <li>trao đổi, chia sẻ kinh nghiệm về máy tính đời đầu.</li>
</ul>

<p>Mình đọc mọi thư nhưng có thể phản hồi chậm vài ngày. Nếu nhờ chẩn đoán lỗi máy, bạn hãy nêu rõ cấu hình, triệu chứng và những gì đã thử để mình hỗ trợ được nhanh hơn.</p>

<p>Cách mình xử lý địa chỉ email của bạn được nêu trong <a href="/chinh-sach-rieng-tu">Chính sách riêng tư</a>.</p>
`,
  },
  {
    slug: 'chinh-sach-rieng-tu',
    title: 'Chính sách riêng tư',
    sort: 3,
    description: 'Retro Blog thu thập dữ liệu gì khi bạn đọc: thống kê lượt xem không dùng cookie, không tài khoản, không bình luận.',
    body: `
<p>Trang này giải thích ngắn gọn blog này thu thập và lưu những gì khi bạn truy cập. Cập nhật lần cuối: 29/11/2026.</p>

<h2>Những gì blog không làm</h2>
<ul>
  <li>Không yêu cầu đăng ký hay đăng nhập để đọc.</li>
  <li>Không có bình luận hay biểu mẫu thu thập thông tin.</li>
  <li>Không dùng cookie quảng cáo hay công cụ theo dõi để nhắm quảng cáo.</li>
  <li>Không bán hoặc chia sẻ dữ liệu của bạn cho bên thứ ba.</li>
</ul>

<h2>Thống kê lượt xem</h2>
<p>Blog dùng <strong>Cloudflare Web Analytics</strong> để biết bài nào được đọc nhiều. Dịch vụ này không dùng cookie và không theo dõi bạn qua các trang web khác. Nó ghi nhận số liệu tổng hợp như trang được xem, quốc gia, loại trình duyệt và thiết bị. Chi tiết xem tại chính sách của Cloudflare.</p>

<h2>Dữ liệu lưu trên máy bạn</h2>
<p>Khi bạn đổi giao diện bằng nút chọn ở đầu trang, lựa chọn đó được lưu trong trình duyệt của bạn (<code>localStorage</code>) để lần sau hiển thị đúng. Dữ liệu này không được gửi đi đâu và bạn có thể xóa bất cứ lúc nào qua cài đặt trình duyệt.</p>

<h2>Hạ tầng</h2>
<p>Trang web được phân phối qua Cloudflare, nên Cloudflare xử lý kết nối của bạn (gồm địa chỉ IP) theo cách thức vận hành thông thường của dịch vụ. Phông chữ của blog được tự lưu trữ, không tải từ dịch vụ phông chữ của bên thứ ba.</p>

<h2>Khi bạn gửi email</h2>
<p>Nếu bạn viết thư tới <a href="mailto:tien.dnm@outlook.com">tien.dnm@outlook.com</a>, mình chỉ dùng địa chỉ và nội dung thư để trả lời bạn, không đưa vào danh sách gửi thư và không chia sẻ cho ai. Bạn có thể yêu cầu mình xóa thư bất cứ lúc nào.</p>

<h2>Thay đổi</h2>
<p>Nếu cách blog xử lý dữ liệu thay đổi, trang này sẽ được cập nhật cùng ngày ghi ở đầu trang.</p>
`,
  },
];

let created = 0;
let kept = 0;
for (const p of PAGES) {
  const found = await api('GET', `/items/pages?filter[slug][_eq]=${encodeURIComponent(p.slug)}&fields=id&limit=1`);
  if (found.data?.length) {
    console.log(`= giữ nguyên: ${p.slug} (đã có, không ghi đè)`);
    kept++;
    continue;
  }
  await api('POST', '/items/pages', { ...p, body: p.body.trim(), status: 'published' });
  console.log(`+ tạo: ${p.slug}`);
  created++;
}
console.log(`Xong: tạo ${created}, giữ nguyên ${kept}.`);

// 把 v9/src/ 的各段組成單一網頁檔 site/index.html（READ+ v9 教學版）。
// 取代組員原本的 src/build.sh，組法完全相同，Windows 也能直接用：npm run build:v9
// 改了課文、題目或介面文字，要先重跑注音工具（v9/tools/zhuyin/build_zhuyin.py），再執行這個檔案。
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = (name) => readFileSync(path.join(here, 'src', name), 'utf8');
const out = process.argv[2] || path.join(here, '..', 'site', 'index.html');

// p1_head.html 的最後一行是 </head>，先拿掉，插入注音字型後再補回去
const head = src('p1_head.html').replace(/\n$/, '');
const scripts = ['p3_base.js', 'p4_check.js', 'p5_core.js', 'p5b_zy.js', 'p5c_report.js', 'p6_student.js', 'p7_teacher.js', 'p8_stories.js'].map(src).join('');
const html = head.slice(0, head.lastIndexOf('\n') + 1) + src('p0_font.html') + '</head>\n' + src('p2_body.html')
  + '<script>\n' + scripts + '</script>\n</body></html>\n';

writeFileSync(out, html);
console.log(`已產生 ${path.relative(process.cwd(), out)}（${(Buffer.byteLength(html) / 1024).toFixed(0)} KB）`);

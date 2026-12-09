// Netlify 函式：網址 /api/grade，給 READ+（site/index.html）批改學生的作答。
// API 金鑰放在 Netlify 網站設定的環境變數 ANTHROPIC_API_KEY，不會送到瀏覽器。
// 網頁和函式在同一個網站，所以不需要開放跨網域（CORS）。
import { handleGrade } from '../../server/grade.mjs';

const HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
const reply = (status, value) => new Response(JSON.stringify(value), { status, headers: HEADERS });
const taskName = (value) => ['grade', 'hint', 'report', 'analyze'].includes(value) ? value : 'unknown';
// Netlify CLI 的 `logs --json` 會把函式輸出的內容顯示成空白；不是中文不能寫進紀錄。
// 這裡仍把字串限制為 ASCII，方便逐行 JSON 統計，也避免意外記入學生或 AI 文字。
const asciiLog = (value) => JSON.parse(JSON.stringify(value, (_key, item) =>
  typeof item === 'string' ? item.replace(/[^\x20-\x7E]/g, '_').slice(0, 100) : item));

export default async (req) => {
  if (req.method !== 'POST') return reply(405, { error: '只接受 POST' });
  const text = await req.text();
  if (text.length > 16000) { console.log(JSON.stringify({ event: 'grade', task: 'unknown', status: 413, error: 'too_large' })); return reply(413, { error: '請求內容太大' }); }
  let body;
  try { body = JSON.parse(text); } catch { console.log(JSON.stringify({ event: 'grade', task: 'unknown', status: 400, error: 'bad_json' })); return reply(400, { error: '請求不是正確的 JSON' }); }
  const started = Date.now();
  const result = await handleGrade(body, { signal: req.signal });
  console.log(JSON.stringify(asciiLog({ event: 'grade', task: taskName(body?.task), status: result.status, ms: Date.now() - started, ...result.log })));
  return reply(result.status, result.json);
};

export const config = { path: '/api/grade' };

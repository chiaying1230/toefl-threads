# 共用工具入口：第一版實作與上線交接

更新：2026-12-09。以正式站對應的 `6260fda047d3379b38764c80b4fa4a30fef2ab24` 為基底，獨立 worktree `codex/shared-hub`。入口已發布於 https://toefu.app/hub/ 。新的私有安全規則已發布並回讀核對，READ+ 後端已另部署到 Cloudflare Workers（Sites）；本次開啟 **collectionEnabled:true**，每個帳號仍需先同意說明。

## 已實作

- `/hub/`：8 個已確認納入的工具；4 個社群連結（含 YouTube）。排除 PCP、KnowChip、成長筆記、作業觀察、人工智慧／小教及年表等已排除項目。
- 同網址的入口、TOEFU、`/apps/pr97/`、`/apps/readplus/` 共用原 Firebase project `toefl-threads`、預設 Web App、Auth LOCAL persistence。不建立新 Firebase 專案、不複製帳號、不重新配置 UID，也不以 Email 配對合併帳號。
- PR97 新版移入同網址，新增開局、逐次選擇與時間、結局完整狀態、自願留言與重新開始事件。重按選項不會重複推進。舊版 Apps Script collector 完全不改；新版不重複送舊表單，也不把新紀錄冒充舊版匿名統計。
- 先確認紀錄說明再寫入 `hubUsers/{uid}`；紀錄在其 `events/{uuid}` 子集合。資料僅限本人讀寫，管理者可由既有管理權限處理。沒有新增老師權限、公眾名單或客戶端可寫角色。
- 每筆未同步事件以獨立 localStorage key 暫存，避免跨分頁互相覆寫；依原 UID 重試，不送給下一位登入者。寫入成功但回應遺失時，以同一 UUID 查驗，不重複新增。暫存上限 500 筆／約 2 MiB，超限明示失敗，不宣稱已儲存。伺服器會限制每筆 payload 64 KiB。
- TOEFU「刪除帳號」改為「刪除 TOEFU 資料」並登出，保留共用 Auth 身分與其他工具資料。完整共用帳號刪除目前需由管理者處理，尚未實作自助後台。
- Service Worker 排除 `/hub/`、`/apps/`，不快取上傳開關，也不把失敗的工具網址替換成 TOEFU 首頁。
- READ+ 已移入 `/apps/readplus/`。每次闖關使用新 UUID，依原登入 UID 保存完整軌跡分段、作答／提示／信心、段落停留與完成狀態；不匯入舊 `rp9:` 匿名紀錄。原始碼建置與移除評審示範均保留。
- READ+ 新 AI 端點 `/api/hub-grade` 驗證 Firebase 簽署 token、App Check、固定來源與輸入大小；目前端點為 `https://toefu-readplus-api.chiaying999wen.chatgpt.site/api/hub-grade`，部署成功。驗證／評分共用程式在 `integrations/readplus/`，實際 Worker 來源與版本見其 README。現有原站與舊 AI 端點保留。

## 驗證與界線

在本機 `localhost` / `127.0.0.1` / `file:` 只開預覽，不初始化正式 Firebase，也不允許真實帳號登入。此版本的單元測試與 Firestore Emulator 均使用虛構帳號和紀錄；沒有讀取玩家資料。

- 帳號／暫存／TOEFU 刪除回歸：`node --test scripts/hub/*.test.cjs`。
- 安全規則與原有測驗回歸：在 `scripts/quiz` 安裝其既有 lockfile 依賴後，從 repo 根目錄執行 `node scripts/quiz/node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only firestore --project demo-toefu "node --test --test-concurrency=1 scripts/quiz/*.test.mjs"`。
- 正式入口已確認能開啟 Google 帳戶選擇頁，沒有選擇帳號、建立測試使用者或讀取玩家資料。正式 App Check token、登入後跨頁 UID、實際上傳與 AI 作答仍需使用者登入驗收；本機測試不能代替。Google 彈窗被擋時會提示允許彈窗，不會自動轉進目前跨來源 authDomain 的 redirect 流程。
- 遠端 CI 使用 lockfile 指定依賴、Node 22 與 Java 21，通過帳號／暫存／刪除 17 項、AI／JWT 24 項與 Firestore／原測驗 50 項測試，共 91 項。獨立 Worker 另通過 6 項測試、打包與 ESM 入口檢查。網頁沿用正式站 compat SDK 10.12.2。
- 網址必須保持同一來源，如 `https://toefu.app/`。`www.toefu.app`、GitHub Pages、Apps Script、Netlify、不同瀏覽器及主畫面 App 可能有獨立登入儲存空間。僅使用相同 Google Email 並不等於跨網站無感登入。
- 客戶端遊戲紀錄可被玩家自行偽造，不可直接用來核發證明、競賽獎勵或做正式評量。App Check 與規則提供來源驗證、帳號隔離及結構檢查，未提供權威遊戲判分或伺服器節流。
- 未實作完整跨工具匯出／刪除管理 UI、未對舊匿名資料做身分回填，也未收集來源未曾儲存過的歷史。

## 其餘工具的實際狀態

| 工具 | 入口目前行為 | 完成共用登入／蒐集仍需 |
|---|---|---|
| 他們坐在哪裡？ | 連結原站，尚未共用登入 | 前端接入；Cloudflare Worker 驗證 Firebase token、加入 toefu.app 的 origin，部署並驗證；既有 sid 保留為匿名來源 |
| 注音碰！2 | 連結原 Apps Script | 從指定程式資料欄解出前端；把玩家槽位與登入操作者分開設計；Apps Script 驗證 token 後由可信端寫入，不能信任前端傳入 uid |
| READ+ v9 | 共用帳號新版，已接上獨立 AI 後端 | 前端 UID、私人場次與完整軌跡紀錄已實作。登入後的付費 AI 請求待驗收；跨帳號班級權限未開放，不因班級代碼而讀取他人資料 |
| KJ 島嶼 | 說明需老師啟動，無失效按鈕 | 現有 Node / SSE 服務的託管、登入驗證、房間／組別權限及資料路徑；不能只搬到 GitHub Pages |
| QuickDo | 僅列空白版，尚未開放 | 建立新的獨立儲存空間和空白初始資料；不沿用個人的 localStorage、雲端端點、key 或舊記錄 |
| 即時字幕編輯器 | 說明需本機服務 | Python 後端驗證、同意錄音與逐字稿範圍、物件儲存與預算；音檔不可直接塞進 Firestore |
| 社群 | IG／Threads／TikTok／YouTube 外連 | 僅作入口，不會自動把粉絲、觀眾或平台分析資料連到玩家 Google UID；未使用 Metricool |

## 已發布與驗收狀態

1. GitHub Pages 來源：`claude/magical-davinci-o7fmqc` 的根目錄，網域 `toefu.app`。第一批入口由 PR #2 發布；原本工作目錄的影音／Studio 修改沒有被改動。
2. 已發布入口、PR97、READ+、TOEFU 刪除行為、Service Worker 與隱私說明。另五項工具目前只列入口，需個別接入。
3. 私有 hub 安全規則由 GitHub Actions run `48272882667` 發布成功。發布前比對既有正式規則，僅新增 hub namespace；發布後回讀 SHA-256 `342d5bb03b6e932b84d0a163340b12156e9d83fb2787f011f3c5b5a17b53bb4a` 一致。沒有新增 IAM、登入 provider、Firebase 方案或關閉 App Check。
4. 新 AI 服務健康檢查 200、未認證評分請求 401、固定來源 CORS 正常，金鑰只存服務端 Secret。沒有匯入原匿名研究資料，也沒有對真實玩家作答執行 AI 測試。
5. 已開啟新資料同步；尚未同意說明的帳號不會進入遊戲蒐集。後續真人驗收：使用本人帳號確認 UID 跨頁一致、同意後新紀錄上傳、離線重試及帳號切換。規則的跨帳號拒絕與重試邏輯已由模擬器／單元測試驗證。

若停止新蒐集，先將 collectionEnabled 改回 false；需要伺服器端確實停止時，將新 namespace 的 create 關閉（既有舊分頁可能仍持有 true）。保留本人讀取／刪除權限及已收紀錄。不可因前端回滾刪掉既有 Auth 使用者或資料。

# 共用工具入口：第一版實作與上線交接

更新：2026-12-09。以正式站對應的 `6260fda047d3379b38764c80b4fa4a30fef2ab24` 為基底，獨立 worktree `codex/shared-hub`。本次先發布登入試用版，新的資料上傳開關維持 **false**，待正式規則及 Google 登入驗收後啟用。

## 已實作

- `/hub/`：8 個已確認納入的工具；4 個社群連結（含 YouTube）。排除 PCP、KnowChip、成長筆記、作業觀察、人工智慧／小教及年表等已排除項目。
- 同網址的入口、TOEFU、`/apps/pr97/` 共用原 Firebase project `toefl-threads`、預設 Web App、Auth LOCAL persistence。不建立新 Firebase 專案、不複製帳號、不重新配置 UID，也不以 Email 配對合併帳號。
- PR97 新版移入同網址，新增開局、逐次選擇與時間、結局完整狀態、自願留言與重新開始事件。重按選項不會重複推進。舊版 Apps Script collector 完全不改；新版不重複送舊表單，也不把新紀錄冒充舊版匿名統計。
- 先確認紀錄說明再寫入 `hubUsers/{uid}`；紀錄在其 `events/{uuid}` 子集合。資料僅限本人讀寫，管理者可由既有管理權限處理。沒有新增老師權限、公眾名單或客戶端可寫角色。
- 每筆未同步事件以獨立 localStorage key 暫存，避免跨分頁互相覆寫；依原 UID 重試，不送給下一位登入者。寫入成功但回應遺失時，以同一 UUID 查驗，不重複新增。暫存上限 500 筆／約 2 MiB，超限明示失敗，不宣稱已儲存。伺服器會限制每筆 payload 64 KiB。
- TOEFU「刪除帳號」改為「刪除 TOEFU 資料」並登出，保留共用 Auth 身分與其他工具資料。完整共用帳號刪除目前需由管理者處理，尚未實作自助後台。
- Service Worker 排除 `/hub/`、`/apps/`，不快取上傳開關，也不把失敗的工具網址替換成 TOEFU 首頁。
- READ+ 已移入 `/apps/readplus/`。每次闖關使用新 UUID，依原登入 UID 保存完整軌跡分段、作答／提示／信心、段落停留與完成狀態；不匯入舊 `rp9:` 匿名紀錄。原始碼建置與移除評審示範均保留。
- READ+ 新 AI 端點 `/api/hub-grade` 驗證 Firebase 簽署 token、App Check、固定來源與輸入大小；程式在 `integrations/readplus/`，須部署到既有 Netlify 專案後才可啟用。現有原站與舊 AI 端點保留。

## 驗證與界線

在本機 `localhost` / `127.0.0.1` / `file:` 只開預覽，不初始化正式 Firebase，也不允許真實帳號登入。此版本的單元測試與 Firestore Emulator 均使用虛構帳號和紀錄；沒有讀取玩家資料。

- 帳號／暫存／TOEFU 刪除回歸：`node --test scripts/hub/*.test.cjs`。
- 安全規則與原有測驗回歸：在 `scripts/quiz` 安裝其既有 lockfile 依賴後，從 repo 根目錄執行 `node scripts/quiz/node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only firestore --project demo-toefu "node --test --test-concurrency=1 scripts/quiz/*.test.mjs"`。
- Google 真實 popup、正式 App Check token、正式站跨頁保持 UID 仍須在上線驗收時測試；本機測試不能代替。Google 彈窗被擋時會提示允許彈窗，不會自動轉進目前跨來源 authDomain 的 redirect 流程。
- 本輪規則回歸使用電腦既有 Firebase SDK 10.14.1、firebase-tools 13.35.1 與 Java 21；未重建 repo lockfile 指定的較新版測試依賴。網頁沿用正式站 compat SDK 10.12.2。
- 網址必須保持同一來源，如 `https://toefu.app/`。`www.toefu.app`、GitHub Pages、Apps Script、Netlify、不同瀏覽器及主畫面 App 可能有獨立登入儲存空間。僅使用相同 Google Email 並不等於跨網站無感登入。
- 客戶端遊戲紀錄可被玩家自行偽造，不可直接用來核發證明、競賽獎勵或做正式評量。App Check 與規則提供來源驗證、帳號隔離及結構檢查，未提供權威遊戲判分或伺服器節流。
- 未實作完整跨工具匯出／刪除管理 UI、未對舊匿名資料做身分回填，也未收集來源未曾儲存過的歷史。

## 其餘工具的實際狀態

| 工具 | 入口目前行為 | 完成共用登入／蒐集仍需 |
|---|---|---|
| 他們坐在哪裡？ | 連結原站，尚未共用登入 | 前端接入；Cloudflare Worker 驗證 Firebase token、加入 toefu.app 的 origin，部署並驗證；既有 sid 保留為匿名來源 |
| 注音碰！2 | 連結原 Apps Script | 從指定程式資料欄解出前端；把玩家槽位與登入操作者分開設計；Apps Script 驗證 token 後由可信端寫入，不能信任前端傳入 uid |
| READ+ v9 | 共用帳號新版，AI 未接通時用系統提示 | 前端 UID、私人場次與完整軌跡紀錄已實作。Netlify 管理頁目前要求登入，受保護的 AI 後端待部署；跨帳號班級權限未開放，不因班級代碼而讀取他人資料 |
| KJ 島嶼 | 說明需老師啟動，無失效按鈕 | 現有 Node / SSE 服務的託管、登入驗證、房間／組別權限及資料路徑；不能只搬到 GitHub Pages |
| QuickDo | 僅列空白版，尚未開放 | 建立新的獨立儲存空間和空白初始資料；不沿用個人的 localStorage、雲端端點、key 或舊記錄 |
| 即時字幕編輯器 | 說明需本機服務 | Python 後端驗證、同意錄音與逐字稿範圍、物件儲存與預算；音檔不可直接塞進 Firestore |
| 社群 | IG／Threads／TikTok／YouTube 外連 | 僅作入口，不會自動把粉絲、觀眾或平台分析資料連到玩家 Google UID；未使用 Metricool |

## 發布順序（本次尚未執行）

1. 先確認 GitHub Pages 真正發布來源仍對應此基底，檢查當時最新分支差異。不可覆蓋原本工作目錄的影音／Studio 修改。
2. 在同一套發布中先更新 TOEFU 的刪除行為、Service Worker、隱私說明，再加入入口、PR97 與 READ+。其餘 Apps Script／Cloudflare／Netlify 後端需另行發布。
3. 發布安全規則前複核差異僅新增私有 hub namespace；不放寬其他集合，不關 App Check，不改登入 provider 或 Firebase 方案。先在測試環境驗證，再由有權者發布正式規則。
4. `collectionEnabled:false` 時，可先驗證登入：從入口登入現有測試帳號，再進 TOEFU 和 PR97，核對 UID 一致、原學習資料保留、登出跨頁生效。不用真實玩家當測試資料。
5. 規則和 App Check 驗收通過後才將 `hub/config.js` 的 collectionEnabled 改為 true，同時更新頁面「尚未啟用」文案。用本人同意的測試帳號確認：說明前無寫入、同意後新紀錄私有、另一帳號讀不到、離線重試／切換帳號不串資料。
6. 發布後確認 `/hub/`、`/apps/pr97/`、TOEFU 原入口均正常；不要宣稱其餘工具已完成整合。

若停止新蒐集，先將 collectionEnabled 改回 false；需要伺服器端確實停止時，將新 namespace 的 create 關閉（既有舊分頁可能仍持有 true）。保留本人讀取／刪除權限及已收紀錄。不可因前端回滾刪掉既有 Auth 使用者或資料。

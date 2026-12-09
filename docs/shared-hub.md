# 共用工具入口：第一版實作與上線交接

更新：2026-12-10。以正式站對應的 `6260fda047d3379b38764c80b4fa4a30fef2ab24` 為基底，獨立 worktree `codex/shared-hub`。入口已發布於 https://toefu.app/hub/ 。新的私有安全規則已發布並回讀核對，READ+ 後端已另部署到 Cloudflare Workers（Sites）；本次開啟 **collectionEnabled:true**，每個帳號仍需先同意說明。

## 第二批工具已接入

新增 `/apps/where-they-sit/`、`/apps/zhuyin/`、`/apps/quickdo/`、`/apps/kj/`、`/apps/caption/`，均從原 Firebase UID 與第二版同意開始，不匯入舊紀錄。入口的工具與社群總數不變。

- 故事保留原內容與小燈提示；新增翻頁／事件點選、停留、小考驗與逐次對話。AI 後端已接到受保護的新端點，不再送原匿名試算表。
- 注音碰從試算表「程式資料」的 93 段 gzip 封存還原原 HTML／詞典；沒有讀取作答或成績分頁。記錄玩法、玩家槽位、所有送出的答案、提示、逐題結果及結局。既有匿名瀏覽器進度不讀取。
- QuickDo 移除原個人 Supabase 設定、舊資料匯入入口及 Service Worker，從空白開始。私人工作區在 `hubUsers/{uid}/workspaces/quickdo_{key}`，逐次內容分段存於私人事件。以 revision 防止跨裝置覆蓋；可載入雲端版本，先保留完整本機備份。新帳號不讀取原工具的 localStorage。
- KJ 保留完整小組流程，另建 D1 課堂資料與操作歷程，4 秒輪詢取代本機 SSE。以驗證後 UID 決定主持／組員角色；保留個人想法與分類的階段可見限制，透過活動代碼加入，不公開其他班級列表。已發布後端並確認兩個資料表存在，沒有讀取資料列。
- 字幕保留本機辨識與錄音，已在目前安裝的本機編輯器加入可選文字橋接。由使用者按下送出目前聽打，或自行匯入文字／JSON，才分段存到帳號。沒有公開本機服務、傳送 Google token、上傳音檔或讀取既有聽打。其他電腦仍需安裝原本的本機服務。

第二版說明新增上述蒐集與 KJ 組內分享。舊版本同意不能使用新工具；已同意第二版後，舊版待同步紀錄仍可上傳，不因升級遺失。已排除項目仍不納入。

## 第一批實作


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

## 工具目前狀態

| 工具 | 整合版狀態 | 重要範圍 |
|---|---|---|
| TOEFU、PR97、READ+ | 第一批已上線 | 原 UID 保留；READ+ 全班資料權限仍未開放 |
| 他們坐在哪裡？ | 共用帳號與私人紀錄 | 小燈透過新受保護端點 |
| 注音碰！2 | 共用帳號與逐題紀錄 | 多人槽位歸目前操作帳號，不冒充各玩家本人 UID |
| QuickDo | 新的空白私人工作區 | 舊資料、端點與 key 不讀取 |
| KJ 島嶼 | 線上多人課堂 | 使用者需有活動代碼；保留原階段與角色限制 |
| 即時字幕 | 共用帳號文字同步 | ASR／錄音仍是本機；不自動上傳其他聽打 |
| 社群 | IG／Threads／TikTok／YouTube 外連 | 不串聯粉絲或觀看個資；未使用 Metricool |

## 已發布與驗收狀態

1. GitHub Pages 來源：`claude/magical-davinci-o7fmqc` 的根目錄，網域 `toefu.app`。第一批入口由 PR #2 發布；原本工作目錄的影音／Studio 修改沒有被改動。
2. 已發布入口、PR97、READ+、TOEFU 刪除行為、Service Worker 與隱私說明。第二批新增的五項工具與同意第二版另由後續發布接入；字幕的本機辨識條件仍保留。
3. 私有 hub 安全規則由 GitHub Actions run `48272882667` 發布成功。發布前比對既有正式規則，僅新增 hub namespace；發布後回讀 SHA-256 `342d5bb03b6e932b84d0a163340b12156e9d83fb2787f011f3c5b5a17b53bb4a` 一致。沒有新增 IAM、登入 provider、Firebase 方案或關閉 App Check。
4. 新 AI 服務健康檢查 200、未認證評分請求 401、固定來源 CORS 正常，金鑰只存服務端 Secret。沒有匯入原匿名研究資料，也沒有對真實玩家作答執行 AI 測試。
5. 已開啟新資料同步；尚未同意說明的帳號不會進入遊戲蒐集。後續真人驗收：使用本人帳號確認 UID 跨頁一致、同意後新紀錄上傳、離線重試及帳號切換。規則的跨帳號拒絕與重試邏輯已由模擬器／單元測試驗證。

若停止新蒐集，先將 collectionEnabled 改回 false；需要伺服器端確實停止時，將新 namespace 的 create 關閉（既有舊分頁可能仍持有 true）。保留本人讀取／刪除權限及已收紀錄。不可因前端回滾刪掉既有 Auth 使用者或資料。

第二批來源與後端部署：`integrations/shared-api/README.md`。字幕本機橋接：`integrations/caption/README.md`。所有測試資料均為虛構，未以玩家資料驗收。

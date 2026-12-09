# 共用工具後端

目前已部署於 `https://toefu-readplus-api.chiaying999wen.chatgpt.site`（沿用既有 Sites 專案 `appgprj_6b191f3ead888191b38f9e4cf3545705`）。發布來源 commit `b378a8935fe3189f8da5821713bea3846a154978`。

- `/api/hub-grade`：保留 READ+ 的驗證與 AI 行為。
- `/api/where-chat`：小燈的原教學提示，新增 Firebase ID token／App Check 驗證與限流，不設定舊 SHEET_URL，不把 UID 傳給 AI。
- `/api/kj/*`：KJ 建立／加入／查詢／操作／匯出，驗證同一套 Google UID、App Check 與 Firestore 第二版同意。保留原個人草稿與分群的可見階段，不提供公開的「最新活動」列表。活動代碼只顯示課堂概要；加入後只允許自己的組別與階段資料。

KJ 持久資料與操作歷程存於新增 D1 `DB` 的 `kj_rooms`、`kj_events`。D1 batch 以 revision 比對更新並一併寫入歷程，衝突回 409，不覆蓋他人更新。角色只由驗證後 UID 決定，不信任客戶端 token／角色。主持人每 24 小時最多建 10 個活動，每個執行個體另有限流；這不等於全站費用上限。讀取輪詢會快取同意檢查最多 60 秒，寫入每次重新檢查；Google ID token 與 App Check 仍逐次驗證。

測試 `npm ci --ignore-scripts`、`npm test`；建置 `npm run build`、`npm run validate`。測試採用虛構 UID 與記憶體 SQLite，不呼叫付費 AI 或讀取正式玩家資料。原始案例保留在另一個舊 READ+ 目錄，本目錄是本次實際發布之完整後端來源。金鑰只在 Sites 原生 Secret，不在 Git 或封裝。

未執行真人帳號的正式 App Check、多人完整一堂課或付費 AI 驗收；自動測試和公開端點的未認證拒絕不能取代真人驗收。後續發布應由 Sites source helper 載入同一專案，把本目錄變更同步到其來源後依既有程序建置、封裝與發布。套用過的 D1 migration 不修改，新增下一個 migration。

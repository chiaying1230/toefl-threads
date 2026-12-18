# 新工具接入模板（審查版）
新工具以独立 repository 維護，整合版放在 toefu.app/apps/<tool-id>/。保留原站，先在本機預覽、模擬器及測試帳號驗證。不可把 service account、API secret、UID 或 token 放進網址、QR 或外站 iframe。
 
## 接入步驟
1. 選擇穩定的 tool-id；列出用途、最少必要事件及資料保留方式。預設只記 start/result，不記自由文字、身心狀況、學生姓名、原始音檔或課堂個資。確認必要性及適用的同意版本。
2. 參考 apps/caption/index.html 的 hub-bar、hub-gate 及 scripts 載入順序；使用 hub/account.js、bootstrap.js、private-store.js、tools.js。使用 HubTools.ready 後啟動 UI；每次操作先 HubTools.assert()，再 HubTools.emit('start',{}) 或 HubTools.emit('result',{completed:true})。檢查返回 saved，不能宣稱本機佇列等於雲端已儲存。
3. 同步更新 hub/account.js tool/kind 白名單、firestore.rules 的精確 tool/kind/consent 條件、hub/catalog.json、兩份內嵌 catalog、分享選單及圖標、QR 與 manifest。勿為了方便使用萬用 Firestore 規則。必要時新增伺服器端 payload 欄位驗證。
4. 安全測試：未登入、未同意、不同 UID、帳號切換、離線佇列、重試、超限、任意跳轉、惡意輸入、原站匿名行為及匯出/刪除資料範圍。保留測試資料，不讀正式玩家紀錄。
5. 同意文案、資料管理清單、統計 tool 白名單均更新後才合併。重新跑現有 hub、assets、Firestore emulator 與新後端測試。

## 新作品盤點
GitHub 目前可見 mygame、symbiosis-site、time、ai-skills-hub 等候選 repository。尚未確定用途、公開範圍與資料流，先不加進公開 catalog。既有交接明確排除 PCP、KnowChip、成長筆記、作業觀察、人工智慧／小教及年表；不因這次泛稱新工具而自動恢復公開。吉他捲動外掛也不應為使用本機捲動功能而強制蒐集身分。每個新工具須逐一核對來源及實際必要性。

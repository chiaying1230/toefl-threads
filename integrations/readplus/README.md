# READ+ 共用帳號版

第二批共用工具後端的實際發布來源，包含 READ+、小燈與 KJ，現集中於 [`../shared-api/`](../shared-api/README.md)。本目錄保留第一批 READ+ 原始碼與相容測試。

前端入口 `/apps/readplus/`，與 TOEFU／PR97／hub 使用同一來源與 Firebase Web App。建置：從 repo 根目錄執行 `node integrations/readplus/v9/build.mjs apps/readplus/index.html`。

後端已另外部署至 Cloudflare Workers（Sites）：`https://toefu-readplus-api.chiaying999wen.chatgpt.site/api/hub-grade`。新端點同時驗證 Firebase ID token、App Check token、固定 origin、輸入大小與每個執行個體的請求頻率。驗證只使用 Google 公開簽署金鑰，不要求新增 Firebase 管理者金鑰或 IAM 權限。不把 UID／Email 放進 AI 的輸入，也不記錄作答內容至伺服器 log。

Sites 專案 `appgprj_6b191f3ead888191b38f9e4cf3545705`，已發布的獨立後端來源 commit `6053d5454f8bc62679930d0f194a7a51912c3876`。該來源將本資料夾的驗證／評分邏輯轉為 Worker `fetch` 入口，使用原生環境 Secret；金鑰不在前端、Git 或封裝內。健康檢查 `/api/health` 已回傳 200、`aiConfigured:true`；無登入 token 的評分請求回傳 401，未執行付費 AI 呼叫。

`hub/config.js` 已填入上述新端點。原 Netlify 網頁、原 `/api/grade` 保留。此資料夾的 `netlify/functions/` 是保留的相容實作，並非本次實際部署位置；不要將整合版前端覆蓋 Netlify 原站。

紀錄以 UID／run UUID 分開；原 `rp9:` 匿名資料不會被讀取或匯入。每約 900ms 先保存本機草稿，約每 10 秒／離開頁面／完成時分段入同步佇列；軌跡不截掉前 24,000 筆。重新登入同一帳號後可以恢復草稿同步。因瀏覽器容量、停電或清除網站資料，仍可能有資料未能保存；超限顯示錯誤並提供本次完整 JSON 匯出。每筆 trace 用 stream + offset 重建，重試／多分頁恢復出現重疊時須按 offset 去除完全相同的片段，不能直接相加。

教師畫面目前僅顯示自己帳號、目前裝置的紀錄。沒有開放跨帳號的班級資料讀取，也未提供學生進度的跨裝置還原。AI 的每個執行個體限流不等於全站預算上限；本次沒有變更供應商預算。尚未執行登入後的付費 AI 測試。

驗證依據：[Firebase ID token 規範](https://firebase.google.com/docs/auth/admin/verify-id-tokens)、[自訂後端 App Check 驗證](https://firebase.google.com/docs/app-check/custom-resource-backend)。

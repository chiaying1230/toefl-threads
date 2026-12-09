# READ+ 共用帳號版

前端入口 `/apps/readplus/`，與 TOEFU／PR97／hub 使用同一來源與 Firebase Web App。建置：從 repo 根目錄執行 `node integrations/readplus/v9/build.mjs apps/readplus/index.html`。

後端是給原 Netlify 專案新增的 `/api/hub-grade`，並保留原 `/api/grade`。新端點同時驗證 Firebase ID token、App Check token、固定 origin、輸入大小與每個執行個體的請求頻率。驗證只使用 Google 公開簽署金鑰，不要求新增 Firebase 管理者金鑰或 IAM 權限。不把 UID／Email 放進 AI 的輸入，也不記錄作答內容至伺服器 log。

**發布後端時，只把此資料夾內 `server/`、`netlify/functions/` 與 package 依賴更新合併至原「閱讀研究」專案。不要用這裡的整合版前端覆蓋 Netlify 原站。** 原 Netlify 的 publish 仍是完整的原 `site/`，不是 TOEFU 的 apps 資料夾。`hub/config.js` 的 readplusAiUrl 只有在新端點部署、驗證完成後才填入。

紀錄以 UID／run UUID 分開；原 `rp9:` 匿名資料不會被讀取或匯入。每約 900ms 先保存本機草稿，約每 10 秒／離開頁面／完成時分段入同步佇列；軌跡不截掉前 24,000 筆。重新登入同一帳號後可以恢復草稿同步。因瀏覽器容量、停電或清除網站資料，仍可能有資料未能保存；超限顯示錯誤並提供本次完整 JSON 匯出。每筆 trace 用 stream + offset 重建，重試／多分頁恢復出現重疊時須按 offset 去除完全相同的片段，不能直接相加。

教師畫面目前僅顯示自己帳號、目前裝置的紀錄。沒有開放跨帳號的班級資料讀取，也未提供學生進度的跨裝置還原。AI 的每個執行個體限流不等於全站預算上限；發布前仍需確認既有 AI 預算設定。尚未執行任何付費 AI 測試。

驗證依據：[Firebase ID token 規範](https://firebase.google.com/docs/auth/admin/verify-id-tokens)、[自訂後端 App Check 驗證](https://firebase.google.com/docs/app-check/custom-resource-backend)。

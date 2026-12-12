# 管理功能安全審查交接（未部署）
基底 b9e07c90d13b3dcf1f879615b317181aa1fa4d4e。審查分支不應合併至正式 Pages，直到以下阻擋事項完成。
 
## 已有實作
- integrations/management/analytics.mjs：以 receivedAt（Asia/Taipei 日界線）計算活躍帳號、兩日以上回訪及日/工具/事件彙總 CSV；去除 UID、自由文字、原始紀錄。最少五帳號門檻並非匿名保證；差分查詢仍可能推知個人活動，正式研究匯出需要固定時間桶、固定發布規則、權限與審查。
- handler.mjs：固定 Origin、POST、請求大小與日期範圍上限、拒絕非管理員；需要經驗證的管理 custom claim 與伺服器 UID allowlist 同時成立。Firebase adapter 使用 Admin SDK 驗證撤銷的 token、App Check app ID 及時間區間查詢。沒有配置正式帳號、憑證或服務。
- admin/：管理 UI，固定端點留空（fail closed）；不可直接將 Admin SDK 憑證送至瀏覽器。需要隔離的 Node backend、指定 dependency lockfile、ADC、IAM 審核、server-side rate limit、查詢成本限制與不含個資的 audit log，然後再接入 UI。
- privacy/：尚未實作完整下載與刪除，頁面禁用；不冒充已可操作。原本的 TOEFU 單工具刪除功能保留。
 
## 資料範圍與刪除阻擋事項
Firestore 私人文件：hubUsers/{uid} 及 events/workspaces、users、profiles、limits、pushTokens；社群 posts、comments、likes、reposts、reports 按實際擁有欄位與共享規則盤點。不要刪除他人內容或其他人的關聯紀錄；計數須維持一致。舊匿名 quiz/review 不可猜測身分後刪除。另需盤點 Cloudflare D1 kj_rooms/kj_events 中嵌入的參與者、群組、活動與共享成果、備份、瀏覽器暫存。不能用刪 Auth 帳號代替刪資料。
 
全刪除需後端工作狀態、重新驗證 Google 登入及明確確認、UID 從驗證 token 取得、拒絕任意指定 UID、先禁止新寫入和重新登入復活、撤銷 token、逐資料源可重試清除、確認不存在後才刪 Auth 身分，清理目前裝置可清理的 UID 專屬暫存。處理其他裝置離線、共享內容、留存例外、失敗恢復與備份保留期限。未完成不得顯示成功。
 
## 新工具盤點
mygame = 小温的成長地圖（原交接已排除成長筆記類，私人內容不主動上架）；time = 作業觀察筆記（已排除）；symbiosis-site = 在地共生型服務研究專題（較適合公開閱讀，未必需要登入）；ai-skills-hub = AI Skills Hub（候選，原始頁有 localStorage，先確認公開範圍及資料流，不匯入舊資料）。未變更原有八款及 QR 清單。接入規格見 new-tool-template.md。
 
## Claude 安全測試
在隔離環境先執行 node --test integrations/management/analytics.test.mjs，再跑既有 hub / Firestore Emulator / shared-api 套件。測試拒絕未登入、過期或撤銷 token、假 claim、admin 不在 allowlist、假 App Check、任意 origin、轉址、超量資料、CSV 公式、XSS、時間區間與小樣本差分攻擊。用虛構 UID 及資料；禁止在正式站執行刪除、負載或其他可能破壞資料的測試。現有原始碼含實作但新測試未經本次執行驗證，不代表安全認證。

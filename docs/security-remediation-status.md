# 2026-12-12 安全審查修補進度（PR #6）

本次依據 security-review-toefu-app.md 獨立重作可核對的修補。報告中 Claude 的 security-review-fixes 分支未在 GitHub 找到，原始 patch/diff 與攻擊測試檔未提供，因此不是直接套用或重現該份 patch。僅修改 codex/hub-management-audit；不得部署正式規則、網站、Worker 或讀取正式使用者資料。

## 本次分支已寫入的修補（須以最新 CI、實機及複審驗證）

| 項目 | 本次變更 |
|---|---|
| C1 | TOEFU post.id 輸出 HTML 屬性轉義；新貼文與關聯 ID 格式限制 |
| H1 | KJ HTML 屬性中的 ID 轉義，群組及想法 ID 白名單 |
| H2 | 活躍 limits 文件不可由使用者刪除；逾 10 分鐘可刪 |
| M1 | 計數器綁定確切集合，回覆增減需對應同一批次的實際回覆 ID；前端同步傳送 commentId |
| M3 | 推播時區夾限、權杖篩選、偏好規則 |
| M4/M8 | 原始測驗日期與伺服器時間相符，reconcile 過濾異常日期；假裝置仍可灌資料 |
| M5 | postStats 新文件僅內建 ID |
| M6/M10 | 訪客併入後清理、帳號切換資料隔離與世代檢查；待跨分頁與實機驗證 |
| M9 | 刪除失敗不吞錯；完整跨裝置防復活、回覆計數、活躍 limits 刪除流程仍未完成 |
| M11/L13 | KJ 不再將原始請求內容寫入稽核事件，新活動大小按 UTF-8 計 |
| M13 | AI 呼叫前檢查同意；KJ 限流先於 Firestore 同意查詢；全球配額仍缺 |
| M14 | QuickDo ID、色彩轉義及載入/匯入資料清理；需複審所有欄位 |
| M19 | 已結束的單一週一至週日固定期間（比原報告建議更保守），人數/事件數取 5 的倍數、回訪率 5% 級距、每帳號每日同工具事件上限 20 |
| L1/L2/L4 | users 欄位白名單、quizStats/state 不公開、SW 排除 admin/privacy |
| L3/L5/L6/L7 | 管理 App Check consume、Google provider 檢查、登出/noindex、單一實例限流與 audit callback、分開投影查詢；須驗證 SDK/索引、持久 audit 與全域限流 |
| L17 | 規則發布 workflow 限正式分支；仍需正式環境保護、IAM 與金鑰審查 |

新增 scripts/quiz/security-review-regression.test.mjs 以及統計/AI 測試。GitHub Shared hub validation 與 Check data 在提交 9bac0d37f1b0e1fedfc4ba1108d7f933f18c10d2 已回報成功。其後仍有 AI 同意及 reconcile 修補，不能用舊提交的通過結果代替最新提交。

## 仍阻擋上線的問題

- Claude 原始 23 檔案 patch 與全部攻擊測試尚未整合；尤其 M2、M7、M9、M12、M15–M18、M20–M22、L8–L12、L14–L16、L18–L23 等未完整驗證或未處理，不可把本清單當成漏洞清除證明。
- 全站跨儲存資料自助匯出與刪除仍未實作；privacy 按鈕仍停用。KJ D1 個人/共享資料刪除與阻止其他裝置復活均需先驗證。不能透過 client 刪除活躍 limits 來繞過節流。
- Admin endpoint 保持空白；不得啟用正式管理讀取。固定週彙總仍有重識別可能，且事件灌入可造成查詢超限。正式索引、全域限流、快照發布規則及權限尚須配置。
- 新工具加入前需另行審核資料流，先不公開。
- 在測試環境執行完整 emulator/CI、Chrome 與 Safari 的登入、同意、切換、重放、CSP 及資料刪除測試；不在正式網站執行破壞性測試。前端與新回覆規則須協調發布，避免舊 SW 前端回覆失敗。正式環境確認 postStats 舊 ID 格式。
- UI/UX 重設待安全與功能驗收通過後開始。

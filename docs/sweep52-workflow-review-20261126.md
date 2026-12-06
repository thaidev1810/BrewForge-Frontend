> Chốt SWEEP52 ngày28/11/2026: **50/54 (92,59%); phạm vi50/52 (96,15%); demo chính16/17**. W01 BLOCKED_DATA (trainer đầu tiên cùng SOP), L02 BLOCKED_TIME (resume04/12/2026 00:00 UTC+7); N02/N04 DEFERRED_BY_USER. Đã sửa3 lỗi BE,2 lỗi FE và3 cải tiến UX;632 API +485 domain +100 FE đạt; typecheck/lint/E2E TS/build đạt. Các tỷ lệ khác bên dưới là lịch sử. Báo cáo: `frontend/docs/sweep52-ui-business-20261127.md`; chi tiết trong ledger.

# SWEEP52 — công việc thực tế, UI và tính hợp lý nghiệp vụ

N02/N04 = DEFERRED_BY_USER. Giữ54ID gốc;52/52 là baseline kế thừa, không phải kết quả chạy mới. Mọi kết quả mới nằm trong ledger riêng và tham chiếu ID gốc, nhánh thêm dùng UX52-/EDGE52- riêng.

Runtime test dự kiến riêng API5120/FE5180, DB UUID loopback mới; demo5177/5115 và recipe18/SOP18/course10/pilot4 không mutation. Không AI/email kể cả endpoint fake. API chỉ prerequisite/readback, không đổi trạng thái trực tiếp trong DB.

| Công việc | Người làm → nhận | Điều kiện | Thao tác UI/kết quả | Happy/unhappy quyết định | Evidence |
|---|---|---|---|---|---|
| A Tài khoản/phiên | ADMIN → từng8role | User active/branch đúng | Login/menu/deep link/profile/password/logout; nhân viên mới nhận quyền | Sai login/inactive/scope, chuyển role/branch, refresh/pending | Ledger mới A01/A02/A03/M01; transport không mock success |
| B Danh mục/SOP | ADMIN/RD_SPECIALIST → RD_MANAGER → TRAINER | Ingredients/equipment/version draft | CRUD/validate/review/reject/revise/release/variants; người sau mở đúng SOP | Invalid units/dose/graph, immutable/owner/reviewer/reference | M02–M07/R01/R03/I01 |
| C PRODUCT/giao học | TRAINER → RD_MANAGER → TM/BM → TRAINEE | Released SOP/course full7modules/quiz/workshop | Submit/return/approve, bulk pick/assign, learner opens | PRODUCT independent INDUCTION, mixed/duplicate/wrongbranch/inactive/page/refetch | W01/T01/T03/T04/T05/T07 |
| D Workshop/lớp | BM → TM → TRAINER → learner | Published course, roster before eligible trainer | Schedule/roster/assign/accept/decline/mark/makeup/usage | Room/trainer/student conflicts, skills separate attendance, capacity/race/cancel | W01/W02/W04/W05a–e/K06/T06/W06 |
| E Thi/chứng chỉ | learner → TRAINER → learner | Lessons/quiz/workshop/cycle gates | Fail/retake/reset/request/book/upload/play/evaluate/certificate | Missing skill, self/scope/old recording, fail practical, no auto-cert | W03/T02/A02/Q02 |
| F Kho/máy | BM A → BM B; RD/TM read | Own branch/lot/unit/asset | Receive/replenish/FEFO/transfer/count/repair + history | Missing/expired/short receipt/last machine/multiple blockers | K03/K04/K05/K06 |
| G Doanh số/đối soát | BM → RD/report | LIVE historical version/date | Manual10/11cups, CSV/XLSX, correct/replenish | K01 exact2000→200→20→1020, double/partial/conflict/late/count | K01/K02/K03/S01/D04 |
| H Quality | QA → BM/TM/TRAINER → QA | Audit exact released version | Optional real image/noimage, corrective/start/retrain/track/close/waiver | Old PASSED not new duty, duplicate/reset/legacy/unfinished close | Q01/Q02/W06 |
| I Pilot/launch | RD_MANAGER → BM branches | Own graphs, criteria/server deadline | New demos concurrently10minutes then3decisions; branch UI | Early/start race/freeze/end/repeateddecision/correct cohort/resources | P10/L01–L04 |
| J Impact/inbox/report | RD/QA/TM → affectedroles | Known entity and scoped source data | Preview/review/commit; linked inbox; filters/export/native push if needed | empty/stale/cross-trigger concurrent, branch/period/unknown/error | I01/N01/N03/D01–D04 |

Mỗi nhánh có expected/actual/persistence/role/route/resource IDs và kiểu bằng chứng riêng. Số request/viewport không nhân ID. Hạng mục transport lỗi khó tạo thật không được thay UI bằng mock; chỉ nhận bằng chứng mức API/isolated hoặc ghi chưa chạy. Đề xuất đổi policy lớn được tách khỏi lỗi sửa trực tiếp.

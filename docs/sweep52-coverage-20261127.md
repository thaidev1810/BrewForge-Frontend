# Coverage lượt mới — giữ54 ID gốc

50 PASS_LIVE_UI; W01 BLOCKED_DATA; L02 BLOCKED_TIME; N02/N04 DEFERRED_BY_USER. **50/54=92,59%; phạm vi50/52=96,15%; demo chính16/17=94,12%.** Baseline lịch sử52/54,17/17 giữ riêng.

| ID | Nghiệp vụ | Kết quả mới | Route | Bằng chứng |
|---|---|---|---|---|
| K01 | Bán/correct/tiếp quầy theo chi nhánh | PASS_LIVE_UI | /store-manager/sales; /store-manager/branch-inventory | [JSON](evidence/sweep52-20261127/case-K01.json) |
| K02 | POS CSV/XLSX và retry | PASS_LIVE_UI | /store-manager/sales | [JSON](evidence/sweep52-20261127/case-K02.json) |
| K03 | FEFO/hết hạn/hủy/kiểm kê và POS muộn | PASS_LIVE_UI | /store-manager/branch-inventory; /store-manager/sales | [JSON](evidence/sweep52-20261127/case-K03-fresh-historical.json) |
| K04 | Điều chuyển nhận thiếu | PASS_LIVE_UI | /store-manager/branch-inventory | [JSON](evidence/sweep52-20261127/case-K04.json) |
| K05 | Thiết bị và nhiều lý do ngừng phục vụ | PASS_LIVE_UI | /store-manager/branch-inventory | [JSON](evidence/sweep52-20261127/case-K05.json) |
| K06 | Tiêu hao workshop độc lập doanh số | PASS_LIVE_UI | /trainer/workshops; /store-manager/branch-inventory | [JSON](evidence/sweep52-20261127/case-K06-fresh.json) |
| W01 | Biên soạn/duyệt và tổ chức workshop nhiều vai trò | BLOCKED_DATA | /trainer/courses; /rd-manager/courses/:id | [Ledger](evidence/sweep52-20261127/ledger.json) |
| W02 | Bàn giao trainer và xung đột lịch/sức chứa/phạm vi | PASS_LIVE_UI | /store-manager/workshops; /training-manager/workshops; /trainer/workshops | [JSON](evidence/sweep52-20261127/case-W02.json) |
| W03 | Học/quiz/thi/video/chứng chỉ PRODUCT không INDUCTION | PASS_LIVE_UI | /barista/learning; /trainer/assessment; /barista/certificates | [JSON](evidence/sweep52-20261127/case-W03-qualified.json) |
| W04 | Học viên vắng tự đề nghị bù và thi | PASS_LIVE_UI | /barista/learning; /store-manager/workshops; /trainer/assessment | [JSON](evidence/sweep52-20261127/case-W05c.json) |
| W05a | Có mặt chưa đạt kỹ năng và luyện lại | PASS_LIVE_UI | /trainer/workshops; /barista/learning/10 | [JSON](evidence/sweep52-20261127/case-W05a.json) |
| W05b | Chờ điểm danh không thành vắng | PASS_LIVE_UI | /trainer/workshops; /barista/workshops | [JSON](evidence/sweep52-20261127/case-W05b.json) |
| W05c | Nghỉ phép vẫn cần học bù | PASS_LIVE_UI | /barista/learning; /store-manager/workshops; /trainer/assessment | [JSON](evidence/sweep52-20261127/case-W05c.json) |
| W05d | Hủy do máy không ghi learner vắng | PASS_LIVE_UI | /store-manager/branch-inventory; /store-manager/workshops; /barista/workshops | [JSON](evidence/sweep52-20261127/case-W05d.json) |
| W05e | Bù sai skill/SOP không thay requirement | PASS_LIVE_UI | /store-manager/workshops; /trainer/workshops; /barista/learning | [JSON](evidence/sweep52-20261127/case-W05e.json) |
| W06 | Tương thích dữ liệu pre024 | PASS_LIVE_UI | See evidence | [JSON](evidence/sweep52-20261127/legacy-legacy-ui-evidence.json) |
| P10 | Pilot trình diễn thực10phút đến ROLLOUT và nhánh thứ hai | PASS_LIVE_UI | /rd-manager/pilots | [JSON](evidence/sweep52-20261127/three-pilot-results.json) |
| A01 | Đăng nhập/phạm vi menu và logout đủ tám role | PASS_LIVE_UI | /admin/* | [JSON](evidence/sweep52-20261127/case-REG-ADMIN.json) |
| A02 | Đổi identity không rò dữ liệu và không tự chấm | PASS_LIVE_UI | /barista/certificates; /barista/workshops | [JSON](evidence/sweep52-20261127/case-A02-current.json) |
| R01 | SOP thủ công đến phát hành | PASS_LIVE_UI | /rd-specialist/recipes; /rd-specialist/versions; /rd-manager/versions | [JSON](evidence/sweep52-20261127/case-REG-SOP.json) |
| T01 | Bulk assignment nhiều trang/mixed/dedup | PASS_LIVE_UI | /training-manager/assignments | [JSON](evidence/sweep52-20261127/case-REG-BULK.json) |
| T02 | Quiz khóa và reset cycle | PASS_LIVE_UI | /barista/learning/:id/quiz; /training-manager/assignments | [JSON](evidence/sweep52-20261127/case-REG-RESET.json) |
| T03 | Video bài giảng đúng mục đích | PASS_LIVE_UI | /trainer/courses/:id; /barista/learning/:id | [JSON](evidence/sweep52-20261127/case-REG-LECTURE-VIDEO.json) |
| Q01 | Audit ảnh tùy chọn/corrective/retraining-waiver/close | PASS_LIVE_UI | /quality-auditor/branch-audits; /quality-auditor/corrective-actions | [JSON](evidence/sweep52-20261127/case-REG-QUALITY.json) |
| Q02 | Hoàn tất nghĩa vụ học lại bằng kỳ thi mới | PASS_LIVE_UI | /quality-auditor/branch-audits; corrective-actions; /barista/learning; /trainer/assessment | [JSON](evidence/sweep52-20261127/case-Q01-fresh-cycle.json) |
| L01 | Pilot thường readiness và chặn go-live | PASS_LIVE_UI | /rd-manager/pilots; /store-manager/launch | [JSON](evidence/sweep52-20261127/case-REG-PILOT.json) |
| L02 | Pilot thường kết thúc/ra quyết định theo lịch | BLOCKED_TIME | /rd-manager/pilots/2 | [JSON](evidence/sweep52-20261127/case-REG-PILOT-DECISION.json) |
| I01 | Impact stale/race/recovery | PASS_LIVE_UI | /rd-manager/impact | [JSON](evidence/sweep52-20261127/case-REG-IMPACT.json) |
| N01 | Notification in-app có reference nghiệp vụ | PASS_LIVE_UI | /barista/notifications; /quality-auditor/compliance | [JSON](evidence/sweep52-20261127/case-N01-current.json) |
| N02 | Email delivery | DEFERRED_BY_USER | See evidence | [JSON](evidence/sweep52-20261127/case-N02-deferred.json) |
| N03 | Web Push delivery | PASS_LIVE_UI | /barista/push | [JSON](evidence/sweep52-20261127/case-N03.json) |
| N04 | AI tạo/sửa SOP | DEFERRED_BY_USER | See evidence | [JSON](evidence/sweep52-20261127/case-N04-deferred.json) |
| N05 | Cloudinary upload bài giảng | PASS_LIVE_UI | /trainer/courses/:id?section=content | [JSON](evidence/sweep52-20261127/case-N05-new-ui.json) |
| S01 | POS mất response sau commit | PASS_LIVE_UI | /store-manager/sales | [JSON](evidence/sweep52-20261127/case-S01-real-network.json) |
| M01 | Quản lý tài khoản | PASS_LIVE_UI | /admin/users; /trainer/account; /barista/account | [JSON](evidence/sweep52-20261127/case-M01.json) |
| M02 | Quản lý chi nhánh | PASS_LIVE_UI | /admin/branches | [JSON](evidence/sweep52-20261127/case-M02.json) |
| M03 | Danh mục nguyên liệu | PASS_LIVE_UI | /admin/ingredients | [JSON](evidence/sweep52-20261127/case-M03.json) |
| M04 | Danh mục loại thiết bị | PASS_LIVE_UI | /admin/equipment | [JSON](evidence/sweep52-20261127/case-M04.json) |
| M05 | Quản lý danh mục | PASS_LIVE_UI | /admin/categories | [JSON](evidence/sweep52-20261127/case-M05.json) |
| M06 | Quản lý sản phẩm | PASS_LIVE_UI | /rd-specialist/products | [JSON](evidence/sweep52-20261127/case-M06.json) |
| M07 | Cấu hình công ty | PASS_LIVE_UI | /admin/settings | [JSON](evidence/sweep52-20261127/case-M07.json) |
| T04 | Quy định đào tạo | PASS_LIVE_UI | /training-manager/regulations; assignments; /trainer/learning | [JSON](evidence/sweep52-20261127/case-T04.json) |
| T05 | Ngân hàng câu hỏi | PASS_LIVE_UI | /trainer/question-bank; /trainer/courses/:id | [JSON](evidence/sweep52-20261127/case-T05.json) |
| T06 | Lifecycle lớp đào tạo cũ | PASS_LIVE_UI | /trainer/classes | [JSON](evidence/sweep52-20261127/case-T06.json) |
| T07 | Lộ trình/giao nhiều khóa | PASS_LIVE_UI | /training-manager/learning-path; /barista/learning-path | [JSON](evidence/sweep52-20261127/case-T07.json) |
| R02 | Feedback/trace SOP | PASS_LIVE_UI | /barista/feedback; /store-manager/feedback; /rd-specialist/feedback | [JSON](evidence/sweep52-20261127/case-R02.json) |
| R03 | Biến thể SOP | PASS_LIVE_UI | /rd-specialist/versions; /rd-manager/versions | [JSON](evidence/sweep52-20261127/case-R03.json) |
| D01 | Audit log/trace tra cứu | PASS_LIVE_UI | /rd-manager/audit-log; trace | [JSON](evidence/sweep52-20261127/case-D01.json) |
| D02 | Báo cáo tuân thủ | PASS_LIVE_UI | /quality-auditor/quality-summary; branch-audits; corrective-actions | [JSON](evidence/sweep52-20261127/case-D02.json) |
| D03 | Báo cáo đào tạo/hiệu quả | PASS_LIVE_UI | /rd-manager/training-progress; course-effectiveness; branch-performance | [JSON](evidence/sweep52-20261127/case-D03.json) |
| D04 | Phân tích doanh số | PASS_LIVE_UI | /rd-manager/sales-analytics | [JSON](evidence/sweep52-20261127/case-D04.json) |
| A03 | Tài khoản/đổi mật khẩu | PASS_LIVE_UI | /barista/account | [JSON](evidence/sweep52-20261127/case-A03.json) |
| L03 | Quyết định REVISE và tác động riêng trên đồ thị pilot | PASS_LIVE_UI | /rd-manager/pilots | [JSON](evidence/sweep52-20261127/repeat-revise-results.json) |
| L04 | Quyết định DISCONTINUE và withdrawal riêng | PASS_LIVE_UI | /rd-manager/pilots | [JSON](evidence/sweep52-20261127/three-pilot-results.json) |

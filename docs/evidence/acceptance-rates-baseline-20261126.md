# Tỷ lệ nghiệm thu — inventory nghiệp vụ26/11/2026

Phạm vi: inventory hiện tại, không phải toàn sản phẩm hay phần trăm phát triển. Cùng danh mục54ca theo luồng/điều kiện đạt được dùng cho cả hai snapshot trước và sau; các bằng chứng cũ được đối chiếu theo mức yêu cầu. FAIL/BLOCKED/NOT_RUN/thiếu evidence đều ở mẫu số. Toàn bộ ca ở danh mục này cần principal UI + persisted readback; API chuẩn bị/kiểm invariant chỉ bổ sung.

| Snapshot | Demo chính | Toàn inventory hiện tại |
|---|---|---|
| before | 16/17 = 94.12% | 30/54 = 55.56% |
| after | 17/17 = 100.0% | 31/54 = 57.41% |

Before = bằng chứng trước triển khai10phút, gồm follow-up và ledger cũ còn áp dụng (không dùng tests xanh để tăng tử số). After = chỉ nâng P10 sau khi có browser result mới. P10 là yêu cầu mới trong scope hiện hành nên giữ trong cả hai mẫu số; riêng bộ K/W trước yêu cầu mới là16/16. L02 dùng ledger natural-calendar ROLLOUT cũ còn áp dụng, không dùng P10 thay thế. Pilot thường1 hiện tại vẫn chờ03/12, không đổi lịch. L03/L04 dùng hai graph riêng chờ27/11.

Alias W01-authoring/roster→W01; W02-missing-certificate→W02; K03-expiry→K03; W05e-SOP→W05e; tám role-regression→A01. Viewports là assertion chung, không nhân case. Ảnh audit tùy chọn thuộcQ01; ca "ảnh bắt buộc" bị loại do không có quy tắc đó, không sửa contract. Read-only menu không nâng CRUD/report flow lên PASS. Danh mục không khẳng định đã phát hiện hết nghiệp vụ toàn sản phẩm.

| ID | Ca / điều kiện đạt | Before | After | Evidence/giới hạn |
|---|---|---|---|---|
| K01 | Bán/correct/tiếp quầy theo chi nhánh — 2000→200→20→1020, ngừng/phục vụ đúng, F5 và nhánh khác | PASS_LIVE_UI | PASS_LIVE_UI | K01 |
| K02 | POS CSV/XLSX và retry — File thật, tăng/giảm tổng, partial errors, cùng key/new submission, một tổng hiệu lực | PASS_LIVE_UI | PASS_LIVE_UI | K02 |
| K03 | FEFO/hết hạn/hủy/kiểm kê và POS muộn — Hai hạn lô, hủy vật lý một lần, hai mốc và số kỳ vọng khớp, late correction không trừ hai lần | PASS_LIVE_UI | PASS_LIVE_UI | K03 |
| K04 | Điều chuyển nhận thiếu — In-transit chưa khả dụng; nhận thiếu và quyền nhánh đúng | PASS_LIVE_UI | PASS_LIVE_UI | K04 |
| K05 | Thiết bị và nhiều lý do ngừng phục vụ — Máy đầu/cuối, sửa máy vẫn giữ chặn nguyên liệu | PASS_LIVE_UI | PASS_LIVE_UI | K05 |
| K06 | Tiêu hao workshop độc lập doanh số — Ghi/lặp/chỉnh total chỉ ghi chênh lệch; workshop/waste/loss tách đúng | PASS_LIVE_UI | PASS_LIVE_UI | K06 |
| W01 | Biên soạn/duyệt và tổ chức workshop nhiều vai trò — PRODUCT hai requirement; return/revise/publish UI; roster hai learner trước phân/nhận trainer; thông tin lịch persisted | PASS_LIVE_UI | PASS_LIVE_UI | W01-authoring, W01-roster, W01 |
| W02 | Bàn giao trainer và xung đột lịch/sức chứa/phạm vi — Decline/reassign giữ roster; sai cert/branch/trùng phòng/trainer; hai context tranh chỗ cuối không vượt capacity | PASS_LIVE_UI | PASS_LIVE_UI | W02, W02-missing-certificate |
| W03 | Học/quiz/thi/video/chứng chỉ PRODUCT không INDUCTION — Learner học UI, trainer độc lập upload/phát/chấm, certificate đúng SOP sau login lại; induction0% | PASS_LIVE_UI | PASS_LIVE_UI | W03 |
| W04 | Học viên vắng tự đề nghị bù và thi — Lý do chặn rõ, learner request bù, học/đạt đúng, learner request thi và trainer đặt lịch; chưa tự cấp cert | PASS_LIVE_UI | PASS_LIVE_UI | W04 |
| W05a | Có mặt chưa đạt kỹ năng và luyện lại — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | W05a |
| W05b | Chờ điểm danh không thành vắng — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | W05b |
| W05c | Nghỉ phép vẫn cần học bù — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | W05c |
| W05d | Hủy do máy không ghi learner vắng — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | W05d |
| W05e | Bù sai skill/SOP không thay requirement — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | W05e, W05e-SOP |
| W06 | Tương thích dữ liệu pre024 — Có provenance schema23; học tiếp/certificate cũ/batch kho giữ nguyên sau upgrade UI | PASS_LIVE_UI | PASS_LIVE_UI | W06 |
| P10 | Pilot trình diễn thực10phút đến ROLLOUT và nhánh thứ hai — Config/role/gate đúng; draft không trừ thời gian; server10phút, F5/tab, chặn sớm/sửa, evaluation có nghĩa, decision race một kết quả và hai nhánh LIVE | NOT_RUN | PASS_LIVE_UI | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| A01 | Đăng nhập/phạm vi menu và logout đủ tám role — Form login tám role, deep link/F5 và logout chặn protected access | PASS_LIVE_UI | PASS_LIVE_UI | REG-ADMIN, REG-RD_SPECIALIST, REG-RD_MANAGER, REG-TRAINER, REG-TRAINEE, REG-BRANCH_MANAGER, REG-QUALITY_AUDITOR, REG-TRAINING_MANAGER |
| A02 | Đổi identity không rò dữ liệu và không tự chấm — Cùng browser đổi user không lộ cert/participant; API self-grade403 bổ sung | PASS_LIVE_UI | PASS_LIVE_UI | REG-IDENTITY-SELF-DENIAL |
| R01 | SOP thủ công đến phát hành — Tạo recipe/version, validate/reject/revise/review/release immutable UI | PASS_LIVE_UI | PASS_LIVE_UI | REG-SOP |
| T01 | Bulk assignment nhiều trang/mixed/dedup — Giữ chọn qua page/search/refetch; mixed outcomes/giao lặp không duplicate | PASS_LIVE_UI | PASS_LIVE_UI | REG-BULK |
| T02 | Quiz khóa và reset cycle — Lần3 UI khóa; TM reset UI và learner mở học cycle mới | PASS_LIVE_UI | PASS_LIVE_UI | REG-RESET |
| T03 | Video bài giảng đúng mục đích — Lưu URL/duyệt/phát UI; playback không tự hoàn thành bài; tách evidence thi | PASS_LIVE_UI | PASS_LIVE_UI | REG-LECTURE-VIDEO |
| Q01 | Audit ảnh tùy chọn/corrective/retraining-waiver/close — Upload ảnh thật; hai close409; giao nghĩa vụ, miễn có lý do rồi close UI | PASS_LIVE_UI | PASS_LIVE_UI | REG-QUALITY |
| Q02 | Hoàn tất nghĩa vụ học lại bằng kỳ thi mới — Không dùng waiver; staff hoàn thành cycle/quiz/video/thi mới, nghĩa vụ COMPLETE rồi auditor close | PASS_ISOLATED | PASS_ISOLATED | ../../e2e-private/retest-20261125-retraining-20261125.json |
| L01 | Pilot thường readiness và chặn go-live — Tạo/start theo ngày thật, coverage thiếu chặn409; phân biệt LIVE và ROLLOUT | PASS_LIVE_UI | PASS_LIVE_UI | REG-PILOT |
| L02 | Pilot thường kết thúc/ra quyết định theo lịch — Natural calendar ENDED and persisted decision/snapshot through UI, F5/repeat409; second-branch normal rollout evidence reported separately, not demanded by this decision case. | PASS_ISOLATED | PASS_ISOLATED | ../../e2e-private/retest-20261125-natural-rollout-20261125.json |
| I01 | Impact stale/race/recovery — Preview cũ409, analyze/review lại; race200/409 và committed persisted UI | PASS_LIVE_UI | PASS_LIVE_UI | REG-IMPACT |
| N01 | Notification in-app có reference nghiệp vụ — Learner request tới đúng staff, mở reference và thực hiện booking/assignment đúng quyền | PASS_LIVE_UI | PASS_LIVE_UI | W03, W04 |
| N02 | Email delivery — Một email thực tới đúng recipient, delivery/config thật; inbox không thay thế | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| N03 | Web Push delivery — Subscribe đúng identity, real push nhận được và cleanup khi logout | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| N04 | AI tạo/sửa SOP — Provider thật, schema/validation và giới hạn repair đúng; không dùng Testing fake làm pass | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| N05 | Cloudinary upload bài giảng — File chooser/upload provider thật, lưu và learner phát; direct local URL không thay thế | PASS_ISOLATED | PASS_ISOLATED | ../../e2e-private/retest-20261125-provider-hosting-20261125.json |
| S01 | POS mất response sau commit — Cùng submission retry sau response mất vẫn một nghiệp vụ; offline trước commit không đủ | PASS_ISOLATED | PASS_ISOLATED | ../../e2e-private/retest-20261125-pos-recovery-20261125.json |
| M01 | Quản lý tài khoản — Admin tạo/sửa/đổi quyền/vô hiệu hóa và phiên bị thu hồi đúng scope | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| M02 | Quản lý chi nhánh — Tạo/sửa/deactivate đúng constraint, picker/refetch và quyền | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| M03 | Danh mục nguyên liệu — Tạo/sửa/inactivate unit/hạn/ngưỡng, tham chiếu SOP giữ đúng | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| M04 | Danh mục loại thiết bị — Tạo/sửa/inactivate class/ngưỡng; không gộp với quản lý tài sản K05 | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| M05 | Quản lý danh mục — Tạo/sửa/inactivate category đúng kind và tham chiếu | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| M06 | Quản lý sản phẩm — Tạo/sửa/inactivate product và phân loại, persisted | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| M07 | Cấu hình công ty — Đổi setting hợp lệ/không hợp lệ và readback đúng quyền | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| T04 | Quy định đào tạo — Tạo/sửa quy định, prerequisite/deadline/retake áp đúng cycle | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| T05 | Ngân hàng câu hỏi — Create/edit/deactivate và dùng đúng question type trong quiz | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| T06 | Lifecycle lớp đào tạo cũ — Lập lớp/session/roster, nhận dạy/mở/điểm danh/đóng hoặc hủy đúng gate | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| T07 | Lộ trình/giao nhiều khóa — Đúng identity/branch, prerequisite và mixed outcomes nhiều course | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| R02 | Feedback/trace SOP — Gửi feedback đúng SOP/người đọc và truy vết liên quan | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| R03 | Biến thể SOP — Author/validate/release variant và định lượng riêng; không suy từ read serving | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| D01 | Audit log/trace tra cứu — Query filters/entity trace đúng scope; nhật ký không chỉnh được | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| D02 | Báo cáo tuân thủ — Filter branch/period đúng số audit/corrective, cross-branch authorization | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| D03 | Báo cáo đào tạo/hiệu quả — Course/branch/period lọc đúng assignment/completion/cert; heading không đủ | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| D04 | Phân tích doanh số — Group/filter thời kỳ/nhánh/control đúng số, F5; tách báo cáo kho K03 | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| A03 | Tài khoản/đổi mật khẩu — Đổi profile/password, validation và xử lý phiên sau thay đổi | NOT_RUN | NOT_RUN | No sufficient principal-flow UI evidence in the current inventory. Menu/URL/test counts are not acceptance evidence. |
| L03 | Quyết định REVISE và tác động riêng trên đồ thị pilot — Pilot riêng đủ hạn; REVISE persisted, lịch sử/launch đúng phạm vi và không ghi đè quyết định pilot khác | BLOCKED_TIME | BLOCKED_TIME | Independent provider-retest pilots2/3 wait until27/11/2026 under frozen calendar dates; all downstream effects not yet evidenced. Prior reports do not establish the whole canonical condition. |
| L04 | Quyết định DISCONTINUE và withdrawal riêng — Pilot riêng đủ hạn; DISCONTINUE persisted, chỉ withdrawal launch đúng version/cohort, lịch sử giữ | BLOCKED_TIME | BLOCKED_TIME | Independent provider-retest pilots2/3 wait until27/11/2026 under frozen calendar dates; all downstream effects not yet evidenced. Prior reports do not establish the whole canonical condition. |

Đối chiếu bổ sung: bốn ledger thực tế về fresh retraining, mất response sau commit, Cloudinary và natural-calendar ROLLOUT được giữ nhãn PASS_ISOLATED nhưng đáp ứng mức UI/HTTP/DB yêu cầu ở inventory. Hai ca REVISE/DISCONTINUE từ báo cáo provider được thêm vào scope, còn BLOCKED_TIME. Phép tính sơ bộ chỉ từ follow-up52ca (26/52 trước,27/52 sau) chưa phản ánh các ledger này và không phải kết quả bàn giao cuối. Không coi adapter tests là UI. Các báo cáo operations/full-retest/provider được dùng để kiểm nguồn gốc và giới hạn.

[Inventory có thể tính lại bằng máy](evidence/acceptance-business-inventory-20261126.json) · [Evidence UI gốc](evidence/branch-workshop-ui-followup-20261126.json) · [Route inventory](branch-workshop-ui-inventory-20261126.md). Timestamp tính lại UTC: 2026-11-26T13:49:58.779792+00:00.

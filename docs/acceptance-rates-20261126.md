> Chốt SWEEP52 ngày28/11/2026: **50/54 (92,59%); phạm vi50/52 (96,15%); demo chính16/17**. W01 BLOCKED_DATA (trainer đầu tiên cùng SOP), L02 BLOCKED_TIME (resume04/12/2026 00:00 UTC+7); N02/N04 DEFERRED_BY_USER. Đã sửa3 lỗi BE,2 lỗi FE và3 cải tiến UX;632 API +485 domain +100 FE đạt; typecheck/lint/E2E TS/build đạt. Các tỷ lệ khác bên dưới là lịch sử. Báo cáo: `frontend/docs/sweep52-ui-business-20261127.md`; chi tiết trong ledger.

# Cập nhật27/11/2026 — tỷ lệ của lượt UI mới

**Inventory gốc:50/54=92,59%. Phạm vi không gồm N02/N04:50/52=96,15%.** 50 PASS_LIVE_UI +1 BLOCKED_TIME(L02) +2 DEFERRED_BY_USER. Demo chính17/17 là tập con54. Baseline52/54 phía dưới giữ nguyên lịch sử; không cộng L02 lịch sử vào lượt mới. N02/N04 không phải PASS. Các ca mở rộng và UX có ID riêng, không đổi mẫu số.

[Coverage54](sweep52-coverage-20261127.md) · [Báo cáo9 phần, nhánh chưa chạy, policy/resume](sweep52-ui-business-20261127.md) · [JSON từng ID/runtime/hash](evidence/sweep52-20261127/ledger.json).

---

# Lịch sử tỷ lệ trước lượt mới

# Tỷ lệ nghiệm thu — inventory nghiệp vụ26/11/2026

**Hiện tại: 52/54 = 96,30%. Demo chính: 17/17 = 100% (tập con của54).** Đây là tỷ lệ nghiệm thu inventory hiện hành, không phải tỷ lệ phát triển toàn sản phẩm.

| Snapshot | Demo chính | Inventory | Phân bố54 ID |
|---|---|---|---|
| Mốc đầu lượt | 17/17 =100% | 31/54 =57,41% | 27 PASS_LIVE_UI,4 PASS_ISOLATED,21 NOT_RUN,2 BLOCKED_TIME |
| Sau hoàn thiện | 17/17 =100% | 52/54 =96,30% | 48 PASS_LIVE_UI,4 PASS_ISOLATED,2 BLOCKED_ENV |

Cả23 ID thiếu đã được xử lý. Trong21 NOT_RUN:19 đạt qua UI, gồm WebPush thật trên Chrome/profile riêng; N02/N04 preflight thiếu cấu hình nên không gọi provider. Hai ca chờ giờ L03/L04 đạt trên pilot demo riêng10phút. Không có ID đang PASS được xác định hồi quy. K01 có mutation retest riêng; workshop→quiz→đề nghị thi→MP4 upload/playback→đánh giá→chứng chỉ được chạy với học viên mới. W01/W02 và các nhánh makeup/excused/thiếu kỹ năng khác giữ chứng cứ principal actions trước, không tuyên bố phát lại đủ17ca. P10 giữ bằng chứng ROLLOUT trước, pilot4 chỉ được kiểm tra đọc/retention; L03/L04 là graph riêng.

Bốn PASS_ISOLATED Q02/S01/N05/L02 giữ đúng nguồn và SHA. Mẫu số54/ID gốc bất biến, các alias/viewport/PREP/regression không cộng ca. [Danh sách23 và cách resume](inventory54-completion-20261126.md), [kết quả từng ca và runtime/hash](evidence/inventory54-completion-results-20261126.json), [inventory máy đọc54 ID](evidence/acceptance-business-inventory-20261126.json), [snapshot31/54 bất biến](evidence/inventory-completion-baseline-20261126.json), [báo cáo trước lượt](evidence/acceptance-rates-baseline-20261126.md).

| ID | Nghiệp vụ / điều kiện gốc | Trước | Sau | Bằng chứng / giới hạn |
|---|---|---|---|---|
| K01 | Bán/correct/tiếp quầy theo chi nhánh — 2000→200→20→1020, ngừng/phục vụ đúng, F5 và nhánh khác | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| K02 | POS CSV/XLSX và retry — File thật, tăng/giảm tổng, partial errors, cùng key/new submission, một tổng hiệu lực | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| K03 | FEFO/hết hạn/hủy/kiểm kê và POS muộn — Hai hạn lô, hủy vật lý một lần, hai mốc và số kỳ vọng khớp, late correction không trừ hai lần | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| K04 | Điều chuyển nhận thiếu — In-transit chưa khả dụng; nhận thiếu và quyền nhánh đúng | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| K05 | Thiết bị và nhiều lý do ngừng phục vụ — Máy đầu/cuối, sửa máy vẫn giữ chặn nguyên liệu | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| K06 | Tiêu hao workshop độc lập doanh số — Ghi/lặp/chỉnh total chỉ ghi chênh lệch; workshop/waste/loss tách đúng | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| W01 | Biên soạn/duyệt và tổ chức workshop nhiều vai trò — PRODUCT hai requirement; return/revise/publish UI; roster hai learner trước phân/nhận trainer; thông tin lịch persisted | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json |
| W02 | Bàn giao trainer và xung đột lịch/sức chứa/phạm vi — Decline/reassign giữ roster; sai cert/branch/trùng phòng/trainer; hai context tranh chỗ cuối không vượt capacity | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json |
| W03 | Học/quiz/thi/video/chứng chỉ PRODUCT không INDUCTION — Learner học UI, trainer độc lập upload/phát/chấm, certificate đúng SOP sau login lại; induction0% | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| W04 | Học viên vắng tự đề nghị bù và thi — Lý do chặn rõ, learner request bù, học/đạt đúng, learner request thi và trainer đặt lịch; chưa tự cấp cert | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| W05a | Có mặt chưa đạt kỹ năng và luyện lại — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| W05b | Chờ điểm danh không thành vắng — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| W05c | Nghỉ phép vẫn cần học bù — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| W05d | Hủy do máy không ghi learner vắng — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| W05e | Bù sai skill/SOP không thay requirement — Thao tác thật phía staff và learner, gate/blocker đúng sau F5 | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json |
| W06 | Tương thích dữ liệu pre024 — Có provenance schema23; học tiếp/certificate cũ/batch kho giữ nguyên sau upgrade UI | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| P10 | Pilot trình diễn thực10phút đến ROLLOUT và nhánh thứ hai — Config/role/gate đúng; draft không trừ thời gian; server10phút, F5/tab, chặn sớm/sửa, evaluation có nghĩa, decision race một kết quả và hai nhánh LIVE | PASS_LIVE_UI | PASS_LIVE_UI |  |
| A01 | Đăng nhập/phạm vi menu và logout đủ tám role — Form login tám role, deep link/F5 và logout chặn protected access | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json |
| A02 | Đổi identity không rò dữ liệu và không tự chấm — Cùng browser đổi user không lộ cert/participant; API self-grade403 bổ sung | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| R01 | SOP thủ công đến phát hành — Tạo recipe/version, validate/reject/revise/review/release immutable UI | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| T01 | Bulk assignment nhiều trang/mixed/dedup — Giữ chọn qua page/search/refetch; mixed outcomes/giao lặp không duplicate | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| T02 | Quiz khóa và reset cycle — Lần3 UI khóa; TM reset UI và learner mở học cycle mới | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| T03 | Video bài giảng đúng mục đích — Lưu URL/duyệt/phát UI; playback không tự hoàn thành bài; tách evidence thi | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| Q01 | Audit ảnh tùy chọn/corrective/retraining-waiver/close — Upload ảnh thật; hai close409; giao nghĩa vụ, miễn có lý do rồi close UI | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| Q02 | Hoàn tất nghĩa vụ học lại bằng kỳ thi mới — Không dùng waiver; staff hoàn thành cycle/quiz/video/thi mới, nghĩa vụ COMPLETE rồi auditor close | PASS_ISOLATED | PASS_ISOLATED | ../../e2e-private/retest-20261125-retraining-20261125.json |
| L01 | Pilot thường readiness và chặn go-live — Tạo/start theo ngày thật, coverage thiếu chặn409; phân biệt LIVE và ROLLOUT | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| L02 | Pilot thường kết thúc/ra quyết định theo lịch — Natural calendar ENDED and persisted decision/snapshot through UI, F5/repeat409; second-branch normal rollout evidence reported separately, not demanded by this decision case. | PASS_ISOLATED | PASS_ISOLATED | ../../e2e-private/retest-20261125-natural-rollout-20261125.json |
| I01 | Impact stale/race/recovery — Preview cũ409, analyze/review lại; race200/409 và committed persisted UI | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json |
| N01 | Notification in-app có reference nghiệp vụ — Learner request tới đúng staff, mở reference và thực hiện booking/assignment đúng quyền | PASS_LIVE_UI | PASS_LIVE_UI | branch-workshop-ui-followup-20261126.json; branch-workshop-ui-followup-20261126.json |
| N02 | Email delivery — Một email thực tới đúng recipient, delivery/config thật; inbox không thay thế | NOT_RUN | BLOCKED_ENV | inventory54-completion-results-20261126.json / N02 |
| N03 | Web Push delivery — Subscribe đúng identity, real push nhận được và cleanup khi logout | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / N03 |
| N04 | AI tạo/sửa SOP — Provider thật, schema/validation và giới hạn repair đúng; không dùng Testing fake làm pass | NOT_RUN | BLOCKED_ENV | inventory54-completion-results-20261126.json / N04 |
| N05 | Cloudinary upload bài giảng — File chooser/upload provider thật, lưu và learner phát; direct local URL không thay thế | PASS_ISOLATED | PASS_ISOLATED | ../../e2e-private/retest-20261125-provider-hosting-20261125.json |
| S01 | POS mất response sau commit — Cùng submission retry sau response mất vẫn một nghiệp vụ; offline trước commit không đủ | PASS_ISOLATED | PASS_ISOLATED | ../../e2e-private/retest-20261125-pos-recovery-20261125.json |
| M01 | Quản lý tài khoản — Admin tạo/sửa/đổi quyền/vô hiệu hóa và phiên bị thu hồi đúng scope | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / M01 |
| M02 | Quản lý chi nhánh — Tạo/sửa/deactivate đúng constraint, picker/refetch và quyền | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / M02 |
| M03 | Danh mục nguyên liệu — Tạo/sửa/inactivate unit/hạn/ngưỡng, tham chiếu SOP giữ đúng | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / M03 |
| M04 | Danh mục loại thiết bị — Tạo/sửa/inactivate class/ngưỡng; không gộp với quản lý tài sản K05 | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / M04 |
| M05 | Quản lý danh mục — Tạo/sửa/inactivate category đúng kind và tham chiếu | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / M05 |
| M06 | Quản lý sản phẩm — Tạo/sửa/inactivate product và phân loại, persisted | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / M06 |
| M07 | Cấu hình công ty — Đổi setting hợp lệ/không hợp lệ và readback đúng quyền | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / M07 |
| T04 | Quy định đào tạo — Tạo/sửa quy định, prerequisite/deadline/retake áp đúng cycle | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / T04 |
| T05 | Ngân hàng câu hỏi — Create/edit/deactivate và dùng đúng question type trong quiz | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / T05 |
| T06 | Lifecycle lớp đào tạo cũ — Lập lớp/session/roster, nhận dạy/mở/điểm danh/đóng hoặc hủy đúng gate | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / T06 |
| T07 | Lộ trình/giao nhiều khóa — Đúng identity/branch, prerequisite và mixed outcomes nhiều course | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / T07 |
| R02 | Feedback/trace SOP — Gửi feedback đúng SOP/người đọc và truy vết liên quan | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / R02 |
| R03 | Biến thể SOP — Author/validate/release variant và định lượng riêng; không suy từ read serving | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / R03 |
| D01 | Audit log/trace tra cứu — Query filters/entity trace đúng scope; nhật ký không chỉnh được | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / D01 |
| D02 | Báo cáo tuân thủ — Filter branch/period đúng số audit/corrective, cross-branch authorization | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / D02 |
| D03 | Báo cáo đào tạo/hiệu quả — Course/branch/period lọc đúng assignment/completion/cert; heading không đủ | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / D03 |
| D04 | Phân tích doanh số — Group/filter thời kỳ/nhánh/control đúng số, F5; tách báo cáo kho K03 | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / D04 |
| A03 | Tài khoản/đổi mật khẩu — Đổi profile/password, validation và xử lý phiên sau thay đổi | NOT_RUN | PASS_LIVE_UI | inventory54-completion-results-20261126.json / A03 |
| L03 | Quyết định REVISE và tác động riêng trên đồ thị pilot — Pilot riêng đủ hạn; REVISE persisted, lịch sử/launch đúng phạm vi và không ghi đè quyết định pilot khác | BLOCKED_TIME | PASS_LIVE_UI | inventory54-completion-results-20261126.json / L03 |
| L04 | Quyết định DISCONTINUE và withdrawal riêng — Pilot riêng đủ hạn; DISCONTINUE persisted, chỉ withdrawal launch đúng version/cohort, lịch sử giữ | BLOCKED_TIME | PASS_LIVE_UI | inventory54-completion-results-20261126.json / L04 |

## Hai blocker còn lại

N02 cần Email:Host/From/Port/EnableSsl và auth test phù hợp, PickupDirectory rỗng, cùng inbox do người dùng xác nhận (0 thư đã gửi, hạn2). N04 cần Llm:ApiKey/Model (và BaseUrl nếu không dùng mặc định) test được phép, Testing vẫn fake (0 request thật, hạn3). Chạy `python frontend/scripts/inventory54-provider-preflight.py` từ repo để kiểm tra presence, không in secret hoặc gửi provider. Sau khi bổ sung cần opt-in adapter thật trên host cô lập rồi chạy flow thật; không coi preflight là PASS. Không có mốc chờ ngày cho hai ca này.

N03 đã giải quyết: Chromium incognito bị permission denied; Chrome/profile test riêng đăng ký201, một push thật provider accepted, getNotifications có title, Windows10 Action Center có2 UI Automation matches cho title tổng hợp, logout server subscriptions0 và readback browser subscription=null. Không dùng in-app làm bằng chứng. Pilot thường1 vẫn chờ03/12 độc lập với hai quyết định demo đã nghiệm thu.

## Kiểm tra kỹ thuật lượt này

API full625/625, Domain485/485; bổ sung test composer choices1/1 sau đó. FE100 behavioral/authoring/session checks, typecheck/lint/E2E TypeScript/build; nhật ký cụ thể và scope regression trong evidence JSON. Tests hỗ trợ không thay principal UI và không làm tăng tử số.

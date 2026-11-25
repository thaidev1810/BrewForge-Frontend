# Đồng bộ BE merge — 20/11/2026

> Follow-up sau bàn giao: [prerequisite/legacy/cross-trigger/pilot](followup-20261120.md). Đã phát hiện **cross-trigger FAIL_BE** với duplicateaudit trên2graph riêng; pilot1 đã **ENDED/REVISE** (staff4/2, thiếu7ngàydoanh số). Các kết quả trong báo cáo merge dưới đây là lịch sử lượt trước, không nâng thành bảo đảm cross-trigger hoặc legacy mutation.

## Phạm vi và build

BE `main` HEAD/merge **f76c8d0bf343fa86099a85ae1cde85ede329fd7c**, parents `33e2ed273b7fbb91ada2c0bbaf43a3cc4a3ed9d6` và `a66733724d6f09bd774554199ec7854cdf8b2cef`. Baseline tài liệu18/11 là first parent; cả hai phạm vi trùng nhau: **58 files, +2270/−227**. BE worktree sạch đầu/cuối lượt, chỉ đọc. FE `feat/train` có dirty work trước lượt; giữ nguyên cả staged/unstaged/untracked, không commit/push/pull/reset. Không thấy AGENTS.md áp dụng tại workspace/parents/source. Đã đọc guidelines và skill UI/UX Pro Max; query error recovery chọn hướng giữ form và nêu bước tiếp theo, không thay thiết kế.

Anonymous GET `http://localhost:5113/api/v1/system/info` thực tế trả commit đúng SHA trên, environment Development, startedAt `2026-11-19T19:31:23.0438378+00:00`, database reachable, expected/applied **23/23**, latest `023_notification_reference.sql`, missing/changed rỗng, ready=true. Đây là bằng chứng metadata build + checksum ledger; không thay thế kiểm tra từng constraint hoặc provenance binary độc lập. Commit do assembly informational version hoặc `BREWFORGE_COMMIT`; schema log do initializer ghi. Không start/stop BE: startup có thể migrate **và seed** nếu InitializeOnStartup=true. Không chạy scripts/SQL/DB reset, không đọc/sửa .env/credentials, không thay clock.

## Delta → FE

| BE/hành vi xác minh từ source và tests | FE đồng bộ | Bằng chứng |
| --- | --- | --- |
| CorrectiveActionDto.obligations; trạng thái PENDING/ASSIGNED/EXEMPTED; completed do server tính | Tab Học lại hiển thị từng người, nghĩa vụ hiện tại, khóa/SOP, trạng thái lần học, ngày giao, lý do miễn; không tính completion trên FE | G19-A…G live + ảnh nghĩa vụ |
| POST corrective-actions/{id}/obligations/{employeeId}/exempt, auditor, reason trim bắt buộc≤500 | Dialog miễn có lý do, giữ validation/draft khi lỗi; kết quả tiếng Việt | Validation isolated + API blank400/exempt200 |
| Retraining ALREADY_ENROLLED chỉ là cycle đã tồn tại; SKIPPED EXEMPTED/INACTIVE/WRONG_BRANCH/NOT_FOUND | Receipt giải thích không phải hoàn thành, dịch EXEMPTED; refetch Quality/Training/Coverage/Notifications/Reports | Node/74browser + runtime dedup |
| close409 RETRAINING_INCOMPLETE, details employeeIds: employee N: NOT_ASSIGNED/NOT_PASSED/LEGACY_PENDING | Dịch lý do theo mã, giữ dialog/ghi chú, server vẫn quyết định đóng | Node reasons + live gate |
| PRODUCT prerequisite mặc định null, cấu hình riêng vẫn enforce | Không tìm thấy hardcode PRODUCT→INDUCTION trong consumer; giữ blocked/PREREQUISITE, sửa hai demo | New user live path + existing blocked path fixtures |
| 401 stable rule; refresh single-use/grace30s | Terminal rules kết thúc phiên ngay, không refresh; mất phản hồi/5xx/TOKEN_ALREADY_USED giữ pair nhưng chặn reuse không xác định; sessionStorage/generation/cache giữ nguyên | 27Node session + live dedicated account |
| impact409 IMPACT_STALE khác IMPACT_ALREADY_COMMITTED | Giữ dialog, khóa submit preview cũ, yêu cầu phân tích mới và xem lại; không auto analyze/commit/retry | Isolated four-width + empty committed live |
| NotificationDto.referenceType/referenceId/context nullable | Allowlist route nội bộ theo GET permission; không dùng context URL/title để suy ID; loại chưa có route và legacy có fallback | 11 isolated delta + inbox live |
| StockLossLineDto thêm openingCountedOn/closingCountedOn | Regenerate types; chưa có UI Stock consumer, không dựng module kho | Source/StockApiTests review; NOT_RUN stock live |

Generator cũ dừng ở guard191→193; đối chiếu hai endpoint mới trước khi cập nhật guard. Sinh **193 operations/263 wire types-enums**, rà diff chỉ fields/enum/endpoints đã xác minh. System.Info anonymous có roles[] rỗng, dùng trực tiếp trong test/deployment check; không đưa vào login/menu. Không thay generator bằng parser suy đoán mới.

## G-19 — PASS_RUNTIME trong phạm vi ca mới

Run **MERGE_20261120_mwnyeint**: dedicated user IDs **27/28**, historical enrollment **136/147**, fresh audit/action **8/6**, linked retraining enrollment **148/149**. Reset audit/action **9/7**, cycle **150**. API nghiệp vụ local đã được cho phép trong session; dùng prefix riêng. Password chỉ ở ignored private ledger, không báo cáo/export. User27 sau ca cuối INACTIVE; user28 ACTIVE, role/branch đã trả lại, mật khẩu test đổi và phiên đã thu hồi. Không sửa account dùng chung.

| Ca | Kết quả mới |
| --- | --- |
| a. PASSED trước action | PASS_LIVE_API: close409, GET action vẫn mở |
| b. Đã giao/chưa đạt | PASS_LIVE_API: cycle mới khác ID cũ, completed=false, close409 |
| c. Hai người/còn một chưa đạt | PASS_LIVE_API: người đầu đạt cycle148, người sau chưa đạt; close409 |
| d. Đủ đúng nghĩa vụ | PASS_LIVE_API: cả148/149 PASSED và có VALID cert đúng SOP; close200, GET CLOSED |
| e. Sai khóa/SOP/cycle | PASS_LIVE_API: khóa induction không liên quan bị409 RETRAINING_COURSE_NOT_ALLOWED; cert/cycle cũ không hoàn tất action mới. Biến thể thay liên kết trực tiếp sai SOP bằng SQL không chạy |
| f. Giao lặp/đồng thời | PASS_LIVE_API: hai repeat concurrent trả enrollmentIds rỗng, obligation IDs/cycle IDs giữ nguyên |
| g. Reset | PASS_LIVE_API: quiz sai→LOCKED→reset ASSIGNED; completed=false, close409 dù cycle148 cũ PASSED |
| Inactive/miễn | PASS_LIVE_API: INACTIVE skipped vẫn chặn; reason trắng400; miễn có lý do→EXEMPTED/completed=true→close200 |

Source: nghĩa vụ tạo khi audit FAILED tạo action; SQL020 bổ sung pending legacy cho action mở; fallback DutiesOfAsync khi assign/exempt. FK bền vững action/employee/course/version/enrollment; unique(action,employee), index active enrollment bỏ PASSED/CLOSED. Giao lại cùng action giữ cycle đã liên kết đang mở; completed căn cứ đúng enrollment.State=PASSED và CompletedAt≥AssignedAt, hoặc EXEMPTED. Không lọc bỏ inactive/chuyển branch khi đọc nghĩa vụ; skip không miễn. Reset xóa completion và lấy quiz/practical từ EnrolledAt mới; FE không suy stage bằng lịch/cert cũ.

Nhiều action cùng user/course có thể liên kết chung cycle đang học, với AssignedAt riêng; chưa kiểm live biến thể này hay concurrent giữa hai action khác nhau. Row lock chỉ serialize cùng action; không suy toàn hệ thống đã chống mọi race. Legacy/moved-branch live chưa chạy. Lịch sử FAIL của G-19 tại action4/5 giữ nguyên; không đổi assertion cũ và không tính lịch sử vào lượt mới.

## Auth, impact, notifications và kho

Auth live trên user28 riêng: đổi role/branch/password khiến **access cũ401 SESSION_REVOKED**, đăng nhập lại lấy role mới; inactive user27→ACCOUNT_INACTIVE. Duplicate refresh trong30s→TOKEN_ALREADY_USED, cặp mới vẫn dùng được. Logout chỉ revoke refresh→TOKEN_REVOKED; access còn hợp lệ đến expiry. Reuse token đã rotate sau **31giây thực**→TOKEN_REUSED và access mới→SESSION_REVOKED. Network/timeout/5xx/late-response/logout-pending/cache behavior kiểm isolated; không gọi chúng là business E2E. Test dùng token snapshot chỉ trong bộ nhớ để tránh background refetch đã logout trước khi probe; không ghi token ra artifact.

Impact không có fingerprint/version input: server so **tập (entity type,id)** Course/Certificate/BranchLaunchStatus đã preview với tập hiện tại, details affected: NEWLY_AFFECTED/NO_LONGER_AFFECTED. Transaction + advisory lock theo **trigger type/id**, header concurrency token bảo vệ cùng run. Hai run cùng trigger serialize; **hai trigger khác nhau tác động dữ liệu chung không có shared lock** trong source, không khẳng định được bảo vệ toàn cục. Empty run live read/commit/repeat409 đã qua. Bổ sung live riêng ingredient20/recipe17/version19/course17: hai run `869d45586a544b3fa6a11a7d7b48d7da` và `ac25382cac854e22b7c40fc1701a27f3` commit concurrent cùng trigger, đúng một200/một409 IMPACT_STALE. Chỉ course17 test mới thành OUT_OF_DATE; run sau vẫn committed=false. UI thật gửi run stale nhận409, giữ dialog/khóa submit tại1440/768/390/360. Không chạm khóa demo cũ. Legacy/cross-trigger live chưa chạy; không tự commit kết quả mới.

Notification reference types: ENROLLMENT/CERTIFICATE/COURSE/PRACTICAL_SCHEDULE/TRAINING_CLASS/BRANCH_AUDIT/RECIPE_FEEDBACK/PILOT/RECIPE. FE chỉ mở route hiện có mà role có GET; schedule/feedback chưa có detail route thì fallback. Ownership/branch vẫn do target endpoint enforce; không preview object qua inbox/context. Target403/404 dùng ErrorState chuẩn, thông báo vẫn nằm trong inbox. Live assignment/reset có reference đúng cycle150 và inbox link thật; legacy/unknown/disallowed fixture qua. Reminder dedup có advisory lock trong scheduler transaction; không suy mọi loại thông báo đều dedup.

Stock: cửa sổ mỗi ingredient `(openingCountedOn,closingCountedOn]`, bỏ dòng nếu cùng một count; receipts/sales giữa opening thực tế và from được tính; conversion theo đơn vị ingredient vẫn dùng UnitConverter, không đổi wire unit/error contract khác. Ngày tương lai theo TradingCalendar Việt Nam. POS consumer không đổi vì không dùng Stock DTO.

## Kiểm thử và ảnh

- PASS_ISOLATED: npm test **100 checks** (37 integration +36authoring +27session), merge delta **11 checks**; browser authoring **74**, session **11**, public smoke **5**. Những counts này là checks, không phải lifecycle.
- Typecheck/lint/production build/E2E TS pass; main chunk cuối **473.36kB**, không cảnh báo>500kB.
- Playwright chọn theo kết quả cuối từng spec: **20pass/1skip**, gồm5 live wrappers mới (G-19; reset/exempt; auth; empty impact/pilot; concurrent/stale impact),3 isolated UI (stale; inbox; close giữ note qua reload + miễn required),10consumer và2media. Không cộng lượt lỗi harness vào pass count. Consumer regression10pass/1skip (public,8roles,protected video/POS); actual browser zoom skipped. Media2pass (Cloudinary errors/cancel/save-fail; protected source switch), không upload Cloudinary thật.
- Các lỗi harness đã sửa: inventory assertion191 cũ; copy assertion empty impact cũ; stale submit bị gỡ khi blocked thay vì disabled; quiz fail cần học lại các bài trước lần thi tiếp; Branches.List là paged; auth background logout cần snapshot token trong memory. Giữ business assertion và log kết quả thật.
- BEFORE: **NOT_CAPTURED**. Không chụp được UI cũ trước sửa trong lượt này; không dựng ảnh bằng rollback. AFTER dưới đây chỉ chứng minh trạng thái sau sửa, không phải cặp before/after giả.

Ảnh1440px: [nghĩa vụ live](../ui-test-results/MERGE_20261120/OBLIGATIONS/QUALITY_AUDITOR-1440x1000/after.png), [inbox live](../ui-test-results/MERGE_20261120/INBOX-LIVE/TRAINEE-1440x1000/after.png), [stale live](../ui-test-results/MERGE_20261120/IMPACT-STALE-LIVE/RD_MANAGER-1440x1000/after.png), [stale isolated](../ui-test-results/MERGE_20261120/IMPACT-STALE/RD_MANAGER-1440x1000/after.png), [reference/legacy isolated](../ui-test-results/MERGE_20261120/INBOX-REFERENCE/TRAINEE-1440x1000/after.png). Tổng20ảnh AFTER, mỗi nhóm có768/390/360x1000 và evidence.json, masking identity/PII. Artifacts ignored, không export storage/HAR/trace. Đã xem trực tiếp mobile nghĩa vụ/stale, chưa OCR-audit toàn bộ ảnh.

## Giới hạn còn lại

Không có FAIL_BE mới trong phạm vi đã chạy. Không đóng các gap ngoài delta bằng suy luận. NOT_RUN: configured prerequisite live (không đổi quy định toàn chuỗi), legacy impact live, cross-trigger race, notification deleted target/moved-branch live, legacy obligation live, stock writes/reports live, đầy đủ authorization action matrix8roles, full bulk/class booking/trainer-certification lifecycle mới. Bulk/search/paging/self-assessment/reset/video/POS dùng các regression nêu trên; không tuyên bố mọi biến thể đã live pass. Pilot1 hiện ENDED, endDate11/11, evaluation INCOMPLETE/coverageComplete=false: **BLOCKED_DATA** cho quyết định cuối, không còn blocker chờ ngày. Không ghi final decision hoặc sửa roster để vượt coverage.

Lệnh chọn: `npm run typecheck`, `npm run lint`, `npm test`, `node scripts/verify-merge-delta.mjs`, `npm run build`, `npx tsc -p e2e/tsconfig.json --pretty false`; Playwright config `playwright.final-flows.config.ts`, specs36/37/38 và20/35/isolated-media. Specs36/38 dùng checkpoint riêng và tài khoản riêng, không chạy các spec G-19 lịch sử để ghi đè kết quả cũ. Không chạy lại mù toàn bộ lifecycle trên checkpoint đã đóng/inactive hoặc course17 đã OUT_OF_DATE; muốn vòng độc lập dùng run/ledger mới sau kiểm dữ liệu.


## Quyết định nghiệp vụ tiếp theo cùng ngày

PRODUCT trực tiếp, INDUCTION độc lập. Các kết quả/configuration trong báo cáo này giữ nguyên như lịch sử; hướng dẫn chấp nhận PRODUCT→INDUCTION được thay bởi [quyết định và lượt kiểm thử mới](product-direct-20261120.md). Không chạy lại cross-trigger, không thay quyết định pilot cũ.

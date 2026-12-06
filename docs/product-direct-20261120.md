# PRODUCT trực tiếp — 20/11/2026

## Quyết định hiện hành

Người dùng được giao, học và nhận chứng chỉ PRODUCT trực tiếp khi hoàn thành điều kiện của chính PRODUCT. INDUCTION độc lập, không phải tiên quyết PRODUCT. Đây là quyết định nghiệp vụ, không phải mặc định tạm thời hoặc workaround. Các mô tả cũ cho phép cấu hình INDUCTION → PRODUCT trong báo cáo lịch sử không còn là hướng dẫn hiện hành.

BE read-only `main/f76c8d0bf343fa86099a85ae1cde85ede329fd7c`; runtime localhost5113 cùng SHA, ready, schema23/23. FE baseline `a7802c7`, localhost5173, API thật, demoMode false. Không sửa regulation, BE, seed, env, credentials hoặc dữ liệu demo chung. Không chạy lại cross-trigger; FAIL_BE cũ giữ nguyên.

| Vị trí | Hành vi kiểm tra | Trái quyết định? | Xử lý |
| --- | --- | --- | --- |
| TrainingRegulation.Resolve / MissingPrerequisiteAsync | Null bỏ kiểm tra chứng chỉ tiên quyết; cấu hình khác null kiểm tra chứng chỉ theo loại khóa | Cơ chế tổng quát vẫn có thể biểu diễn cấu hình lệch | Giữ BE read-only; nếu PRODUCT→INDUCTION xuất hiện phải báo BE/quản trị, không bypass |
| GET TrainingRegulations | PRODUCT id2 prerequisiteType null; bốn loại hiện tại đều null | Không | Không sửa cấu hình dùng chung |
| Assignment / bulk / learning path | Server quyết định điều kiện, không có hardcode bắt INDUCTION cho PRODUCT trong FE | Không | Giữ quyền, branch, active, dedup và skip từng người |
| LearningPathPage | Copy cũ nói hoàn tất tiên quyết để mở giai đoạn sau | Gây hiểu sai các nhóm là chuỗi bắt buộc | Copy nhóm độc lập; cảnh báo PRODUCT bị cấu hình lệch mà không mở khóa giả |
| Authoring / assignment / course detail / learner | Thiếu hướng dẫn PRODUCT độc lập | Thiếu thông tin nghiệp vụ | ProductLearningNotice tiếng Việt, không lộ DTO/API |
| Quiz / practical / certificate | Nội dung, bài học, lượt thi, video/checklist và quyền/phạm vi | Không | Giữ nguyên gate và kiểm tra lại cả nhánh từ chối |

Regulation có API POST tạo/PUT cập nhật `/training-regulations`, không chỉ đọc; role TRAINING_MANAGER quản trị. Lượt này chỉ GET. Course PRODUCT chỉ TRAINER tạo/submit, RD_MANAGER approve theo SOP; TRAINER hoặc TRAINING_MANAGER được giao theo contract, lượt bulk này dùng TRAINING_MANAGER. TRAINING_MANAGER approve PRODUCT bị403. Direct assessment khác lớp có SOP: trainer khác người học, trong phạm vi branch, không đòi chứng chỉ BR34 dành cho giảng dạy lớp. Người tải video phải là người đánh giá; không tái sử dụng recording đã chấm.

Source `LearningPathService.MissingPrerequisiteAsync` trả missing rỗng ngay khi prerequisite null. Khi khác null, implementation join certificate với course theo loại khóa; không lọc trạng thái certificate/SOP ở phép kiểm này. Đây là mô tả cơ chế đang có, không phải lý do cho phép cấu hình INDUCTION bắt buộc trước PRODUCT. Không có hardcode INDUCTION → PRODUCT được tìm thấy ở FE; thay đổi lần này sửa hướng dẫn tuần tự và fixture cũ, giữ nguyên quyết định eligibility từ server.

## Dữ liệu và phạm vi lượt mới

Run `PRODUCT_DIRECT_20261120_mwo0zgqf`: ingredient24, recipe21, SOP/version23 mới, course21. SOP được chuẩn bị/phát hành bằng API chính thức; không tái sử dụng SOP/chứng chỉ/kết quả học cũ. Course authoring/submit/approve bằng UI. Video là tệp kỹ thuật tổng hợp, kiểm tra cơ chế minh chứng, không chứng minh năng lực pha chế người thật.

Hai người mới user30/31, role TRAINER, branch1 được tạo qua API và chọn bulk qua UI. Không dùng TRAINEE vì tạo TRAINEE tự gắn enrollment hội nhập theo lộ trình bắt buộc; TRAINER là người học hợp lệ, không đổi role tài khoản có sẵn. Không có thao tác tạo/giao/hoàn thành INDUCTION cho các tài khoản này. Trainer đánh giá user5 khác user30, cùng branch1; direct enrollment không có trainingClassId nên attendance/lịch lớp không áp dụng.

Ledger ID và tài khoản nằm trong `e2e-private/product-direct-20261120.json` được gitignore; không công khai username/password/token. Kết quả cuối từng ca được cập nhật sau readback. Các lần fail locator/HTTP201 của harness đã được sửa không phải FAIL_BE; không cộng rerun hay viewport thành case mới.

## Bằng chứng

Ảnh lịch sử trước sửa copy và sau sửa cùng fixture, role/viewport: `ui-test-results/PRODUCT_DIRECT_20261120_UI/PATH/TRAINEE-{1440,768,390,360}x1000/{before,after}.png` — PASS_ISOLATED, không dùng để chứng minh server cho phép PRODUCT.

Ảnh live: `ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/`, mỗi case có `evidence.json`, role/viewport, ảnh che PII. Mốc CREATE-PRODUCT, APPROVED, BULK-TWO-NO-INDUCTION, BULK-RECEIPT, DIRECT-NO-INDUCTION, QUIZ-PASSED, PRACTICAL-PASSED, CERTIFICATE-F5, NO-INDUCTION-AFTER-RELOGIN. Chỉ mốc thực sự có artifact và assertion mới được tính pass.

Lỗi tràn header với tên dài ở768px có BEFORE thật: `LEARNING-OVERFLOW/TRAINER-LEARNER-768x1000/before.png`. Sửa co tên trong header tablet; AFTER cùng tài khoản/dữ liệu/viewport và assertion không tràn trang. Không dựng BEFORE cho các trang chưa tái hiện lỗi.

## Kết quả và regression

Xem phần cập nhật kết quả cuối dưới đây. Coverage learner0 là mục tiêu toàn bộ UI; learner1 bulk/readback và ca giới hạn quiz qua API, không gọi cả hai đã hoàn thành. Pagination live chỉ kết luận khi thật sự chuyển được trang; regression isolated giữ coverage nhiều trang.

Lịch sử G19/cross-trigger/pilot giữ nguyên trong [follow-up](followup-20261120.md). Lượt này không xác nhận lại lỗi cross-trigger hoặc thay quyết định pilot1 ENDED/REVISE.

## Kết quả cuối lượt

| Ca | Kết quả | Bằng chứng thực tế |
| --- | --- | --- |
| T01 | PASS_LIVE_UI + API | User30 chưa có INDUCTION, enrollment163 mở trực tiếp `/trainer/learning/163`, không điều hướng hội nhập |
| T02 | PASS_LIVE_UI | Course21 từ SOP23 mới; tạo, nội dung bắt buộc, 7 câu quiz, checklist, submit TRAINER và approve RD_MANAGER qua UI; PUBLISHED sau đọc lại |
| T03 | PASS_LIVE_UI + API | Checkbox user30/31, receipt giao mới2, enrollment163/164; F5 roster mỗi người đúng1; giao lặp API không tạo enrollment mới |
| T03 tìm kiếm | PASS_LIVE_UI | Lựa chọn user30 còn khi đổi tìm kiếm và chọn user31 |
| T03 phân trang live | BLOCKED_DATA | Directory branch1 chỉ17 người, không có trang2; không tạo thêm người chỉ để làm đầy trang. Pagination/giữ lựa chọn nhiều trang PASS_ISOLATED trong browser-authoring |
| T04 | PASS_LIVE_UI + API | User30 tự hoàn thành mọi bài qua UI, quiz lần1 đạt100; trainer5 tải WEBM và chấm UI; enrollment163 PASSED, tự sinh certificate18 VALID đúng course21/SOP23/enrollment163, assessedById5; F5 và đăng nhập mới đọc đúng |
| T05 | PASS_LIVE_API + UI evidence | Trước flow user30/31 không có certificate hoặc INDUCTION enrollment; sau flow cả hai vẫn0 INDUCTION enrollment. User30 có đúng1 certificate của PRODUCT21, user31 không có certificate. UI danh sách user30 chỉ PRODUCT |
| T06 thiếu nội dung | PASS_LIVE_API | Submit draft thiếu nội dung/thời lượng/quiz trả409 BR-31, không có gate INDUCTION |
| T06 sai role duyệt | PASS_LIVE_API | TRAINING_MANAGER approve PRODUCT trả403; RD_MANAGER UI duyệt thành công |
| T06 chưa đọc bài | PASS_LIVE_API | Quiz trước đọc bài trả409 BR-32; không sinh lượt thi. Direct assignment không có lớp nên attendance/lịch lớp N/A |
| T06 quiz chưa đạt/hết lượt | PASS_LIVE_API | User31 fail3 lần, đọc lại module sau mỗi lần fail; LOCKED; lần kế tiếp409 BR-33; không có certificate |
| T06 tự chấm/thiếu video | PASS_LIVE_API | User30 tự đánh giá403 BR-14; trainer5 thiếu video409 PRACTICAL_VIDEO |
| T06 checklist không đạt | PASS_LIVE_UI | Trainer5 tải video thật và đánh giá false: không sinh certificate. Lần sau tải recording mới, đánh giá true: tự sinh18 |
| T06 branch/ownership | PASS_LIVE_API | Tạo riêng user32 TRAINER branch2, chỉ giao PRODUCT (enrollment165); trainer5 branch1 GET165 trả404 NOT_FOUND. User31 hoàn thành bài của163 trả404, không ghi tiến độ người khác |
| Responsive | PASS_LIVE_UI | Form tạo/giao, course detail, learner ở1440/768/390/360; draft/focus giữ; lỗi header768px đã sửa và cùng case AFTER không tràn |
| Policy/path/cấu hình lệch | PASS_ISOLATED | INDUCTION vẫn hiện độc lập; EQUIPMENT prerequisite khác giữ chặn; fixture PRODUCT→INDUCTION hiển thị yêu cầu kiểm tra cấu hình, không sinh link mở khóa giả |

User31 chỉ có coverage bulk UI và negative quiz qua API; không hoàn thành lifecycle. User32 chỉ kiểm branch/resource bằng API; không hoàn thành lifecycle. Chỉ user30 đi hết bài học/quiz và trainer độc lập thực hành/chứng chỉ qua UI. Không cấp chứng chỉ thủ công, đổi role cũ hoặc dùng lịch sử học cũ để rút gọn.

Các endpoint chính: `POST /courses`201, `POST /courses/21/submit`200, `POST /courses/21/approve`200, `POST /assignments`201; `POST /enrollments/163/lessons/{lessonId}/complete`200, `POST /enrollments/163/quiz-attempts`200, `POST /enrollments/163/practical-videos`201, `POST /enrollments/163/practical-evaluation`200. Readback qua `/me/enrollments`, `/me/certificates`, `/enrollments/{id}`, `/assignments` và `/system/info`. DTO, URL và status được đối chiếu source/controller, không tự suy từ tên UI.

### Mở ảnh

- Policy path copy [BEFORE768](../ui-test-results/PRODUCT_DIRECT_20261120_UI/PATH/TRAINEE-768x1000/before.png), [AFTER768](../ui-test-results/PRODUCT_DIRECT_20261120_UI/PATH/TRAINEE-768x1000/after.png) — isolated, 4 viewport có trong cùng thư mục.
- Header learner thật [BEFORE768](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/LEARNING-OVERFLOW/TRAINER-LEARNER-768x1000/before.png), [AFTER768](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/LEARNING-OVERFLOW/TRAINER-LEARNER-768x1000/after.png).
- [Tạo PRODUCT](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/CREATE-PRODUCT/TRAINER-1440x1000/retest.png), [đã duyệt](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/APPROVED/RD_MANAGER-1440x1000/retest.png).
- [Chọn hai người chưa học hội nhập](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/BULK-TWO-NO-INDUCTION/TRAINING_MANAGER-1440x1000/retest.png), [receipt](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/BULK-RECEIPT/TRAINING_MANAGER-1440x1000/retest.png).
- [Mở học trực tiếp390](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/DIRECT-NO-INDUCTION/TRAINER-LEARNER-390x1000/retest.png), [quiz100](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/QUIZ-PASSED/TRAINER-LEARNER-1440x1000/retest.png).
- [Practical PASSED](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/PRACTICAL-PASSED/TRAINER-EVALUATOR-1440x1000/retest.png), [certificate18 sauF5](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/CERTIFICATE-F5/TRAINER-LEARNER-1440x1000/retest.png), [chỉ PRODUCT sau đăng nhập mới](../ui-test-results/PRODUCT_DIRECT_20261120_mwo0zgqf/NO-INDUCTION-AFTER-RELOGIN/TRAINER-LEARNER-1440x1000/retest.png).

Ảnh practical ban đầu chụp quá sớm ở loading đã được chụp lại sau assertion UI loaded/PASSED và API readback; không dùng ảnh loading làm bằng chứng. BEFORE không bị ghi đè. Artifact gitignored nằm ở máy hiện tại, không chứa auth state/HAR/raw headers.

### Regression mới chạy

- `npm run typecheck`, `npm run lint`, E2E TypeScript (toàn bộ `.ts` dưới `e2e`), production build: PASS.
- `npm test`:100 checks (37 integration,36 authoring,27 session) PASS_ISOLATED; `verify-merge-delta`:11 PASS_ISOLATED.
- Browser scripts:74 authoring,11 session,5 smoke PASS_ISOLATED; dùng Vite riêng5175, không chạm business BE. Server này được dừng sau kiểm tra.
- Actual-source Domain:25 PASS_ISOLATED, không DB/migration/seed; fixture tiên quyết cấu hình chuyển sang EQUIPMENT, giữ logic có hiệu lực theo ngày.
- Playwright isolated:20 case riêng biệt ở spec21/35/37/40/42 và isolated-media PASS_ISOLATED sau sửa locator và chạy lại ca screenshot bị navigation làm gián đoạn; giữ auth/session, approval, assignment, learning path, media/video và retraining. Không cộng rerun hoặc4viewport thành case mới.
- Live spec41: các checkpoint tạo/duyệt, bulk, lifecycle, negative API, responsive và read-only evidence đã pass ở lần chạy tương ứng. Đây là một run dữ liệu liên tục, không phải nhiều lifecycle mới. Spec dùng ledger và thứ tự lifecycle; bulk đã hoàn tất được skip khi chạy lại để giữ bằng chứng trước chứng chỉ.

Không có FAIL_BE mới của PRODUCT hoặc BLOCKED_ENV trong lượt này. FAIL_FE header đã sửa, retest pass. BLOCKED_DATA chỉ pagination live17 người; cơ chế nhiều trang đã kiểm isolated. Cloudinary upload ra dịch vụ thật NOT_RUN; regression chỉ validation/cancel/error/media trên fixture và không đổi cơ chế upload. Kỹ năng người thật NOT_RUN vì recording là video kỹ thuật. Impact cross-trigger FAIL_BE lịch sử vẫn tồn tại, không sửa và không cộng vào kết quả lượt mới.

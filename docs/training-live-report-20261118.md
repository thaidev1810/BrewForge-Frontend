# BrewForge — giao khóa nhiều người, TRAINER học và video

Ngày kiểm tra: **18/11/2026, UTC+7**. Run `TRAINING_20261118`. Đây là kết quả lượt mới; số liệu 04–06/11 chỉ dùng tìm checkpoint, không cộng vào lượt này.

**Kết luận:** giao một khóa cho ba người qua UI/API thật hoạt động; TRAINING_MANAGER giao được cho TRAINER theo danh sách tên. TRAINER A đã học, thi và có chứng chỉ PRODUCT đúng SOP do TRAINER B đánh giá, sau đó được chọn dạy session gắn SOP. Video bài giảng **chỉ gắn URL**; upload media bài học nhận **ảnh**, không nhận video. Upload video thực hành là capability riêng đã chạy thật. **G-19 vẫn FAIL trên audit/action mới**, không phải suy từ action CLOSED của lượt cũ.

## Môi trường và bằng chứng

| Thành phần | Quan sát hiện tại |
| --- | --- |
| FE | `feat/train`, HEAD `d53ee3242dc6d511ebcb106176603d89da2d16f9`; sửa trực tiếp working tree, không commit |
| BE | `main`, HEAD `33e2ed273b7fbb91ada2c0bbaf43a3cc4a3ed9d6`; chỉ đọc, worktree sạch |
| Đích browser/API | `http://localhost:5173` → `http://localhost:5113/api/v1`; xác minh runtime config sau đăng nhập; chặn API origin khác |
| Mock | `isDemoMode=false`; live suites không fulfill response, không inject Redux auth; login thật qua form |
| Runtime OpenAPI | GET `/openapi/v1.json`: 3.1.1, **191 operations**; đây là số đếm lại ở lượt này |
| Giới hạn identity | OpenAPI/HTTP200 không chứng minh executable đang chạy đúng HEAD hoặc trạng thái migrations; chưa có build identity được công bố |
| Ngày thực tế | Pilot readback ngày18/11; không đổi clock/DB |
| Delivery | Kiểm cấu hình file email không có channel đủ để gửi và push config trả disabled trước business setup; không gọi SMTP/push subscribe/LLM |
| Dữ liệu riêng | Course13, lesson102; users20–22; TRAINER B23; trainer enrollments58/59; branch5/users24–25 cho negative; draft equipment course14/lesson114; class5/session2; audit7/action5 |
| Secrets | Mật khẩu tài khoản mới sinh trong RAM; khi resume chỉ đổi mật khẩu account run-owned B sau kiểm ownership. Không sửa tài khoản E2E dùng chung, `.env`, credentials, BE hay DB trực tiếp |

`API_SETUP` là tạo prerequisite qua endpoint được phép. `LIVE_UI` là browser gửi mutation thật. `LIVE_API` là lời gọi qua API client hiện hữu của phiên đăng nhập thật. Upload/video tổng hợp chứng minh cơ chế kỹ thuật, **không chứng nhận năng lực người thật**.

Đã đối chiếu `backend/docs/API_CHANGELOG.md` (mục mới nhất03/11), controller/policy/DTO/service/domain và source tests `LessonMediaApiTests`, `AssessmentApiTests`; không chạy BE tests hoặc thay database bằng test factory. Coverage generator so sánh đủ tập191 method/path source với runtime OpenAPI, không chỉ so số đếm.

## Capability hiện hành

| Capability | Role được phép | Request/response chính | UI hiện có/sửa | Live evidence | Cần sửa/gap |
| --- | --- | --- | --- | --- | --- |
| Tạo khóa | TRAINER | `CreateCourseRequest`, không có danh sách người nhận → CourseDto | Biên soạn độc lập với giao khóa | Course13/14, seven modules, submit/approve bằng API_SETUP | Không nhét userIds vào request tạo khóa |
| Duyệt khóa | RD_MANAGER | `Courses.Approve` → PUBLISHED | Review role giữ nguyên | Course13 PUBLISHED readback | Không dùng kết luận TRAINING_MANAGER từ báo cáo lịch sử |
| Bulk assignment | TRAINER, TRAINING_MANAGER | courseId, branchId, employeeIds/allTrainees, deadline/reason → enrollmentIds, alreadyEnrolled(user IDs), skipped(userId/reason) | Checkbox, tìm kiếm, paging, tên đã chọn, đếm, chọn trang, confirmation | `27-training-live`: ba người; repeat; F5/readback; ADMIN403; empty400 | Kết quả mới chưa có userId↔enrollmentId; UI không ghép theo thứ tự |
| Whole branch | Cùng hai role | `allTrainees=true`, employeeIds rỗng: active TRAINEE; TRAINER chỉ được giao khi nêu tên | Mode rõ, đếm active roster trước confirm, không mặc định toàn chi nhánh | `30-assignment-scope`: branch5 riêng; inactive bị loại; thiếu induction bị skip; repeat dedup | Không tuyên bố toàn chi nhánh bao gồm giảng viên |
| Named validation | Cùng hai role | Toàn bộ named roster phải tồn tại/active/cùng branch/role TRAINEE hoặc TRAINER; prerequisite trước SaveChanges | Đổi branch/course xóa selection cũ, reset whole-branch mode | Mixed active+inactive và wrong branch400, count không đổi | Named lỗi là batch refusal; skipped prerequisite áp dụng branch mode |
| Directory | ADMIN/TRAINER/TRAINING_MANAGER/QA/BM theo policy | users/lookup q, role, branchId, includeInactive, ids, page/size | Giữ tên và lựa chọn qua search/page; chọn trang chỉ trang hiện tại | Live tìm ba người; regression isolated chuyển trang/resolve historical label | Không có “chọn tất cả kết quả tìm kiếm” giả; chỉ có chọn trang và mode whole branch riêng |
| Learning path | Own TRAINEE/TRAINER; manager endpoint theo policy | stages, prerequisite, own enrollment IDs; AssignOpenStages riêng | Giữ UI lộ trình hiện tại | TM đọc prerequisite graph của TRAINER; INDUCTION→PRODUCT thực tế | Không gọi assign-open để giả là giao đúng một khóa |
| Own learning/quiz | TRAINEE và TRAINER; ownership ở service | me/enrollments, modules/readLessonIds, complete lesson, quiz/attempts | TRAINER có `/trainer/learning/:id` và quiz | TRAINER A học/thi; video không auto-complete; PASSED readback | Hai attempt0 ban đầu do driver chưa đợi radio; sửa driver, không reset/gỡ gate; attempt3 đạt thật |
| Practical trực tiếp | TRAINER khác người học | multipart `file` → PracticalVideoDto; evaluation practicalVideoId/items | UI upload/evaluate cũ giữ nguyên | B upload/evaluate enrollment58/59; A self upload/evaluate403 BR-14 | Không đòi B có chứng chỉ đúng SOP cho direct enrollment nếu operation không yêu cầu |
| Chứng chỉ | Hệ thống cấp khi đạt; own TRAINEE/TRAINER xem | VALID + đúng course/SOP + assessedById | Không có client cấp chứng chỉ | A VALID INDUCTION và PRODUCT15, assessedById23 | INDUCTION không thay PRODUCT đúng SOP |
| Trainer/session | TRAINER; eligible lookup TRAINER/TM | course-bound eligible trainers; AddSession trainerId/moduleIds | Picker chỉ cho người eligible, có reason | A eligible; session2 lưu; B409 BR-34, không tạo session2nd | BR-34 áp dụng dạy session gắn SOP, không áp tùy tiện vào direct practical |
| Lesson URL | TRAINER author khi DRAFT, module editable; learner xem qua enrollment | LessonRequest.mediaUrl; LessonDto.mediaUrl | Nhãn Đường dẫn video, helper nói rõ không có upload; player direct MP4/WebM/MOV và link provider | Instructor save PUT/F5/play/pause/seek; TRAINER learner play; generated edit409 BR-30; wrong role403 | Không có file upload video bài giảng; provider page chỉ mở link, không giả embed |
| Lesson media file | TRAINER upload/remove; read theo policy của lesson/course/enrollment | multipart image; max5MiB, tối đa8 ảnh/lesson → LessonMediaDto; protected GET | Player không dùng endpoint ảnh làm video | WebM vào AddMedia bị400; URL đã lưu vẫn giữ | File picker video ở đây sẽ sai contract; chưa bổ sung |
| Practical stream | Protected content roles theo controller + enrollment scope | Bearer GET, range206 | ProtectedMedia hiện hữu, không chuyển file riêng tư thành URL public | `08-retest`: decode, SPA đổi recording, Range0–99 trả206/100byte và Content-Range | Seek blob UI và range server được chứng minh riêng |
| Quality/retraining | QA create/retrain/close; scope theo action | named employees/retraining flag, options và result | Giữ notice kiểm nghĩa vụ mới | audit7/action5; no new enrollment; close200/CLOSED | **FAIL G-19**, xem bên dưới |

### Semantics giao khóa cần biết

- “Tạo khóa → gửi duyệt → giao khóa” là nhiều operations thật. Chỉ giao khi khóa đã công bố và đáp ứng tiên quyết.
- `employeeIds` là danh sách cụ thể. `allTrainees=true` không được FE bật từ việc bỏ trống; đổi mode xóa danh sách để tránh request hai nghĩa.
- Named list có người inactive/sai branch bị từ chối trước khi tạo enrollment. Whole branch phân nhóm thiếu prerequisite vào skipped. Giao lại không tạo enrollment mới trên lượt còn tồn tại theo rule BE.
- Source dùng một SaveChanges cho phần tạo enrollment của assignment; chưa chạy concurrency/transaction fault test để tuyên bố atomicity toàn hệ thống. Không thấy batch maximum công bố trong AssignmentRequest; chưa stress test batch lớn.
- Response không ánh xạ người của enrollment mới. UI hiển thị số mới/đã có/bỏ qua và yêu cầu đối chiếu danh sách giao khóa; test join readback bằng **userId thực tế**, không bằng vị trí array.
- Ca33 tạo course15 riêng cho mixed outcome: một người đã có khóa và hai người mới; một POST thật trả đúng `2new + 1already`, receipt tách kết quả, F5 xác nhận mỗi người chỉ có một enrollment. Resume giữ checkpoint và không tạo lại khóa.

## TRAINER lấy chứng chỉ như thế nào?

1. TRAINING_MANAGER và TRAINER đều đã gọi named assignment cho TRAINER qua API thật: TM tạo lượt học của A, TRAINER gọi lại trả alreadyEnrolled đúng A và không duplicate. Chọn branch đúng và khóa PUBLISHED; không đổi A thành TRAINEE. Directory hiển thị role TRAINER và service named roster chấp nhận role này.
2. A vào **Khóa học của tôi**, đọc từng bài, thi ở route của TRAINER. Prerequisite lấy cùng learning-path/regulation, không có bypass riêng cho instructor.
3. B là TRAINER khác A upload video của enrollment/current cycle và đánh giá checklist. A tự upload/tự chấm bị403 BR-14. B phải là người upload bản ghi dùng cho đánh giá; class enrollment còn có rule người tổ chức/session trainer.
4. Khi đủ học phần, bài thi và thực hành, BE cấp VALID. Lượt này A đã đạt PRODUCT trên SOP15, assessor B23.
5. Với session của khóa gắn SOP15, A được eligible và AddSession lưu. B chưa có cert đúng SOP bị409 BR-34. Đây là bằng chứng tách gate **dạy lớp** với **đánh giá direct enrollment**.

Account B mới được tạo theo quyền user đã cấp cho lượt test, không chỉnh role account chung. Chưa test mọi biến thể instructor kiêm learner **trong cùng một lớp**; direct enrollment và session eligibility là hai quan sát tách biệt.

## Inventory video theo loại khóa

| Course | Cấu trúc từ source hiện tại | Video nội dung | Upload nội dung | Quan sát lượt này |
| --- | --- | --- | --- | --- |
| INDUCTION | Không gắn SOP: cả7 module AUTHORED. Nếu có source thì generator theo source | mediaUrl trên lesson editable | Ảnh5MiB/8ảnh, không có video upload | Course13 URL save/F5/instructor & learner playback thật |
| PRODUCT | Bắt buộc SOP RELEASED; first4 GENERATED, technique MIXED, còn lại AUTHORED | Chỉ phần authoring được phép; GENERATED khóa sửa | Cùng image-only capability, không mặc định mọi module editable | Course8 learner/certificate thật; generated module policy đọc source; bound equipment draft kiểm gate tương ứng |
| EQUIPMENT | Có thể không gắn SOP hoặc gắn SOP; cấu trúc phụ thuộc source | mediaUrl ở phần editable | Cùng image-only contract | Draft14 gắn SOP15: generated edit409, authored lesson114 giữ URL sau negative |
| RECERTIFICATION | Bắt buộc SOP, previous version và diff hợp lệ; generator theo diff | mediaUrl chung của lesson editable, không mở generated | Không tìm thấy endpoint video upload riêng | **NOT_RUN live** trong lượt mới; source-verified, không claim tương đương PRODUCT runtime |

Player direct URL có controls, preload none, playsInline; không autoplay, không auto-complete. URL provider không phải file direct được mở bằng link, không dùng iframe/SDK bên thứ ba. Có fallback lỗi phát lại và đọc nội dung bài. Contract chưa có caption/transcript resource hay restricted provider allowlist; không giả có phụ đề. MIME/container MOV, provider khác, video riêng tư qua URL ngoài, mọi browser/codec và physical zoom **chưa được bao phủ hết**.

Ca32 bổ sung URL `.webm` local không tồn tại: save/F5, play báo lỗi rõ; thay bằng URL hợp lệ, save/F5 và phát lại thành công. URL lỗi cũ không tiếp tục được dùng. Không gửi request đến provider bên ngoài để thử lỗi.

## FAIL và blocker hiện tại

**G-19 — FAIL, fresh reproduction:** trước khi tạo audit7/action5, learner có enrollment12 PASSED/certificate8 đã cấp từ trước. Retraining của action mới trả `enrollmentIds=[]`. Chưa có học/thi lại sau action; Close trả200 và readback CLOSED. Test vẫn exit1. Khi resume chỉ giữ FAIL từ chính checkpoint mới, không close hoặc tạo audit khác lặp lại.

Nguồn: `backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs`, `EnsureRetrainingPassedAsync`: tìm bất kỳ enrollment PASSED trên danh sách course phù hợp, chưa ràng action/employee/lượt học hoặc chu kỳ phát sinh sau nghĩa vụ. FE không thể tự chứng nhận đã học lại hoặc sửa gate này.

**Pilot hiện tại:** pilot1 đã ENDED, khoảng04–11/11/2026. Evaluation trả `coverageComplete=false`, `overall=INCOMPLETE`; dữ liệu đã lưu vẫn11 cups. Không còn BLOCKED_TIME của ngày06/11. Final decision positive hiện **BLOCKED_DATA** vì kỳ chưa đủ; không bù dữ liệu giả hoặc đổi clock. Chỉ quan sát trạng thái/evaluation, không claim biết scheduler instance nào đã chuyển trạng thái.

**Lesson video upload — BLOCKED_BE:** `CoursesController.LessonsController.AddMedia`, `CourseService.AddLessonMediaAsync`, `Domain/Courses/LessonMedia.cs` chỉ cho PNG/JPEG/WebP/GIF và rule image. `LessonRequest.mediaUrl` là capability link; practical video thuộc enrollment, không thay thế kho bài giảng.

## FE đã sửa và regression

- PeoplePicker nhiều người dùng checkbox và Chọn trang hiện tại; giữ search/page selection và tên đã chọn; có count; selected-name masks dùng `data-private-person`.
- Đổi branch/course clear employeeIds và mode allTrainees; chuyển whole-branch mode xóa named list. Whole branch xác định active-trainee count bằng lookup thật trước khi xác nhận; không gửi nếu count đang tải/lỗi. Không có batch mutation implicit từ selection rỗng.
- Assignment confirmation nêu khóa/branch/số người; giữ ref lock/busy của ActionDialog chặn submit lặp. Trong lúc triển khai từng có hai confirmation, đã phát hiện bằng live browser và gỡ phần trùng trước retest pass.
- Lesson field ghi Đường dẫn video, nêu rõ URL, không local path hoặc temporary link. Shared LessonVideo cho instructor và learner, tách practical ProtectedMedia. Không thay API client/auth/RTK Query/permissions.
- Tests đổi selector từ native multi-select sang checkbox; giữ kiểm paging/name retention/branch clearing. Driver quiz chờ radio render trước chọn; giữ score/pass thật, không hạ assertion. Time-aware pilot test dùng ngày thật và vẫn kiểm trạng thái cụ thể ENDED, không chấp nhận tùy trạng thái.

Typecheck, lint, E2E TypeScript, Node93, production build; browser authoring74/session11/public5 đã chạy. Các browser authoring/session dùng **TEST_ONLY adapters**, chỉ là PASS_ISOLATED. Live role navigation/F5/logout và protected media chạy riêng, không cộng fixture thành BE pass. Kết quả lượt tổng cuối và denominator operation nằm ở [coverage mới](training-live-coverage-20261118.md).

Lượt gộp cuối17wrappers đạt16pass/1G-19FAIL, exit1. Sau đó thêm ca33 mixed outcome PASS và retest ca32 URL không truy cập được PASS. Tổng các lượt chọn cuối có **18 wrappers riêng biệt:17pass/1FAIL**; không đếm ca32 hai lần và không coi mỗi viewport/request là workflow độc lập.

## Ảnh và tính toàn vẹn

Artifacts ignored dưới `frontend/ui-test-results/TRAINING_20261118/`; không trace/HAR/storageState. Ảnh mask identity và PII; đã xem trực quan một số ảnh, không tuyên bố OCR toàn bộ.

| Thay đổi | Before | After/retest |
| --- | --- | --- |
| Bulk picker | [Before](../ui-test-results/TRAINING_20261118/BULK-PICKER/TRAINING_MANAGER-1440x1000/before.png) | [After](../ui-test-results/TRAINING_20261118/BULK-PICKER/TRAINING_MANAGER-1440x1000/after.png), [ba người](../ui-test-results/TRAINING_20261118/BULK-THREE/TRAINING_MANAGER-1440x1000/retest.png) |
| Instructor video desktop | [Before](../ui-test-results/TRAINING_20261118/VIDEO-CONTROLS-AUTHOR/TRAINER-1440x900/before.png) | [After](../ui-test-results/TRAINING_20261118/VIDEO-CONTROLS-AUTHOR/TRAINER-1440x900/after.png) |
| Instructor video mobile | [Before](../ui-test-results/TRAINING_20261118/VIDEO-CONTROLS-AUTHOR/TRAINER-390x900/before.png) | [After](../ui-test-results/TRAINING_20261118/VIDEO-CONTROLS-AUTHOR/TRAINER-390x900/after.png) |
| Learner video desktop | [Before](../ui-test-results/TRAINING_20261118/VIDEO-CONTROLS-LEARNER/TRAINER-1440x900/before.png) | [After](../ui-test-results/TRAINING_20261118/VIDEO-CONTROLS-LEARNER/TRAINER-1440x900/after.png) |
| Learner video mobile | [Before](../ui-test-results/TRAINING_20261118/VIDEO-CONTROLS-LEARNER/TRAINER-390x900/before.png) | [After](../ui-test-results/TRAINING_20261118/VIDEO-CONTROLS-LEARNER/TRAINER-390x900/after.png) |
| URL editor | [Before course13](../ui-test-results/TRAINING_20261118/LESSON-VIDEO/TRAINER-1440x1000/before.png) | [Initial after cùng draft13](../ui-test-results/TRAINING_20261118/LESSON-VIDEO/TRAINER-1440x1000/after.png); [final editor draft14](../ui-test-results/TRAINING_20261118/VIDEO-URL-EDITOR/TRAINER-1440x1000/retest.png) |
| Skip không giả success | — | [Receipt thật](../ui-test-results/TRAINING_20261118/BULK-SKIPPED/TRAINING_MANAGER-1440x1000/retest.png) |
| Mixed mới/đã có | — | [Receipt2mới/1đã có](../ui-test-results/TRAINING_20261118/BULK-MIXED/TRAINING_MANAGER-1440x1000/retest.png) |

Hai cặp field/picker initial được chụp khi course13 còn DRAFT. Final editor sử dụng draft14 vì13 đã PUBLISHED: đây là **retest khác dữ liệu**, không gọi cặp final editor này là same-data before/after. Bốn cặp VIDEO-CONTROLS dùng đúng role, course13/lesson102/enrollment58, viewport; tạm gỡ **riêng rendering player mới của lượt này** về link để tái hiện before qua API thật rồi áp lại player/retest; không đổi nghiệp vụ hoặc dữ liệu. Ảnh VIDEO-AUTHOR/LEARNER đầu tiên chủ yếu ở đầu trang, không dùng để chứng minh controls; giữ nguyên thay vì ghi đè before.

Lượt regression8role đầu đã refresh một số after của OPS_20261106 theo default test cũ. Before cũ được giữ. Đã thêm `UI_EVIDENCE_RUN_ID` cho file22; lượt tổng cuối dùng `TRAINING_20261118_REGRESSION`, không tiếp tục ghi đè thư mục cũ. Không mô tả ảnh after lịch sử là bất biến.

## Đề xuất BE tối thiểu và acceptance

| Gap | Contract đề xuất, chưa phải endpoint đã triển khai | Acceptance |
| --- | --- | --- |
| G-19 | Nghĩa vụ retraining bền vững theo actionId/userId/enrollmentId/current-cycle, createdAt/completedAt/status; response assign liên kết obligation thật; close dùng obligation này | Pre-action PASSED không cho close; thiếu1người/current-cycle chưa đủ trả409; học lại đúng nghĩa vụ rồi close; concurrency không bỏ sót và transaction không đóng nửa chừng |
| Video bài giảng | Upload resource riêng thuộc lesson, xác định mediaKind/video MIME/container/size; trả resourceId/protected content reference; attach/remove/replace có lifecycle; range GET theo quyền | Upload/save/F5/learner stream/seek; wrong role/branch/owner; bad MIME/size; generated locked; replace không xóa media còn history tham chiếu; private không public; caption/transcript nếu sản phẩm yêu cầu |
| Bulk outcome | Thêm outcomes `{ userId, enrollmentId?, outcome, reason? }`; công bố max batch, named-vs-branch validation và concurrency/idempotency |3người↔3outcomes mapping chính xác, duplicate không tạo thêm, mixed hiển thị từng người, vượt limit rõ status/rule; không dựa thứ tự array |
| Build identity | Endpoint/read-only metadata build commit/version và contract version, tránh secrets | So khớp process/build với source trước release acceptance; không suy từ OpenAPI200 |

## Chạy lại

```powershell
cd D:\capstone\BrewForge\frontend
$env:E2E_ALLOW_BUSINESS_WRITES='true'
$env:UI_EVIDENCE_PHASE='after'
$env:UI_EVIDENCE_RUN_ID='TRAINING_20261118_REGRESSION'
npx.cmd playwright test --config=playwright.final-flows.config.ts 08-retest.spec.ts 13-live-review.spec.ts 22-operations-live.spec.ts 27-training-live.spec.ts 29-obligation-pilot-live.spec.ts 30-assignment-scope.spec.ts 31-media-evidence.spec.ts 32-media-contract.spec.ts --grep 'read-only checkpoint|eight real roles|OPS live task|TRAINING'
npx.cmd playwright test --config=playwright.final-flows.config.ts 33-mixed-assignment.spec.ts
node scripts/report-training-live.mjs
npm.cmd run typecheck
npm.cmd run lint
npx.cmd tsc --noEmit -p e2e/tsconfig.json
npm.cmd test
npm.cmd run build
$env:FE_SMOKE_URL='http://localhost:5173'
node scripts/browser-authoring.mjs
node scripts/browser-session.mjs
node scripts/browser-smoke.mjs
```

Giữ ignored checkpoint `e2e-private/training-20261118.json`; không xóa để tạo lại mù dữ liệu. File26 là capture ban đầu khi course13 còn draft, không dùng làm lệnh resume sau publication. File28 là read-only diagnostic, không thêm vào số luồng nghiệp vụ. G-19 phải tiếp tục làm suite exit1 cho đến khi sửa BE/acceptance thật.

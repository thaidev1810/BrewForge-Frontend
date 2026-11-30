# BrewForge — kiểm thử UI và nghiệp vụ, 26–27/11/2026

**Lượt mới: 50/54 ID gốc = 92,59%; phạm vi đã loại N02/N04: 50/52 = 96,15%.** Còn W01 `BLOCKED_DATA`, L02 `BLOCKED_TIME`; N02/N04 `DEFERRED_BY_USER`, không phải PASS. Baseline lịch sử52/54 được giữ nguyên nguồn/SHA trong `historyBeforeSweep52`, không cộng vào lượt mới. Demo chính16/17 là tập con54 ID, không cộng mẫu số. Không diễn giải các tỷ lệ này là hoàn thiện toàn bộ sản phẩm hoặc mọi tổ hợp unhappy case.

[Ledger54 ID, từng bước/kết quả/persistence/build/hash](evidence/sweep52-20261127/ledger.json) · [Coverage dễ đọc](sweep52-coverage-20261127.md) · [Ma trận công việc/handoff](sweep52-workflow-review-20261126.md).

## 1. Phạm vi UI và vai trò

Đã đăng nhập bằng form thật, context riêng đủ `ADMIN`, `RD_SPECIALIST`, `RD_MANAGER`, `TRAINER`, `TRAINING_MANAGER`, `BRANCH_MANAGER`, `TRAINEE`, `QUALITY_AUDITOR`; menu/deep link/F5/logout và quyền lấy từ source. ADMIN không được coi là vượt mọi quyền. API chỉ chuẩn bị prerequisite hoặc đọc lại, được khai báo theo từng ca; fixture seed không được tính là thi/chứng chỉ PASS.

| Nhóm | Luồng chính và nhánh đã chạy mới qua UI |
|---|---|
| A | Sai login/inactive;8role; đổi tài khoản; profile/password sai/đúng, thu hồi phiên; đổi role/branch; route/scope; JWT hết hạn tự nhiên với nhiều401 và đúng1refresh; F5/logout |
| B | CRUD danh mục, soft-deactivate/tham chiếu; SOP thủ công validate/reject/reopen/revise/review/release; biến thể sai scale/định mức và released immutable; guard đơn vị có lịch sử |
| C | PRODUCT7module/quiz/workshop, return/revise/approve; không cần INDUCTION; bulk nhiều trang/tìm kiếm/refetch/mixed/dedup; learning-path hai khóa; video local và Cloudinary tới learner playback |
| D | BM lập lịch/địa điểm/phòng/sức chứa/roster; TM tìm trainer đủ chứng chỉ, cấp teaching scope rõ ràng; nhận/từ chối/đổi giữ roster; hai quản lý tranh ghế204/409, trùng phòng/trainer, scope; attendance và skill tách biệt; excused/makeup/wrong skill/cancel do máy |
| E | Đọc bài/quiz; fail/exhausted/locked/reset; thiếu workshop không thi; đề nghị/đặt lịch; MP4/MOV upload/playback; checklist fail rồi retake với video mới; sai uploader403, video đã dùng409; certificate đúng SOP/cycle, F5/fresh login |
| F | Nhập lô/đơn vị/hạn, tiếp quầy, FEFO, hết hạn/hủy, điều chuyển và nhận thiếu; hai mốc kiểm kê/lý do/loss; hỏng/sửa/bảo trì/di chuyển máy; máy đầu/cuối và nhiều blocker; history |
| G | K01 chính xác2.000→200→20→1.020 ml; số ly tăng/giảm; CSV/XLSX thật, partial/layout/duplicate/replay; doanh số nhập muộn sau kiểm kê; POS mất response sau commit và explicit retry cùng key không trừ lần hai |
| H | Audit có PNG thật và audit không ảnh; start/assign/dedup/waiver/reason/close; PASSED cũ không hoàn thành nghĩa vụ mới; lượt học mới thực sự học/quiz/video/thi, không waiver, rồi close; lịch sử cũ giữ |
| I | Pilot thường create/start/readiness409; demo10phút thật; ba quyết định trên graph riêng; REVISE trên version đã LIVE; ROLLOUT rồi B học đủ workshop/thi/chứng chỉ/máy/kho mới mở; DISCONTINUE đúng cohort; conflict/repeat/audit |
| J | Impact stale→user analyze/review lại; same-run và Ingredient/RecipeVersion cross-trigger hai UI context200/409; inbox/read-unread/reference; WebPush profile riêng/provider accepted/display/logout server0/browser null; report branch/date/group/control/empty, CSV/XLSX export đọc nội dung thật |

L02 chưa chạy mới đến ENDED/decision theo lịch ngày. Không ép thời gian hay sửa trạng thái DB. Các tổ hợp5xx/timeout cho từng mutation, mọi loại file vượt giới hạn/hủy giữa upload, đổi branch giữa từng tác vụ đang pending, và toàn bộ interleaving hai-tab chưa được phát lại riêng qua UI. Bộ100 kiểm tra FE có TEST_ONLY transport bao phủ một phần lỗi/cạnh tranh nhưng **không được tính thành UI PASS** của các nhánh đó. Xem backlog mở rộng cuối báo cáo; không dùng một PASS của ID rộng để khẳng định đã duyệt mọi tổ hợp.

## 2. Lỗi BE/FE đã sửa và retest

| Vấn đề thật | Nguyên nhân → sửa | Retest |
|---|---|---|
| BE: sửa đơn vị nguyên liệu khiến lô1.000ml thành1.000g | Danh mục cho đổi base unit sau khi có định mức/lịch sử. Guard `CATALOG_UNIT_IN_USE`409, guidance field `unit`; advisory lock chung với nhận hàng, stock receipt/count và workshop usage. Chưa dùng thì vẫn đổi đơn vị; sửa tên/thuộc tính cùng đơn vị vẫn được | Tái hiện UI trước sửa giữ lại; UI sau sửa409/draft giữ/F5 vẫn1.000ml; tests21 liên quan, gồm race lần nhập đầu với đổi đơn vị |
| BE: pilot mới dùng lại đúng version đang LIVE không thể ghi nhận bán thử | `GoLive` gọi lại global open và bị “already LIVE”; pilot chưa có `WentLiveAt`, evaluation INCOMPLETE. Cho phép explicit join vào pilot khi đủ chứng chỉ hiện tại, giữ nguyên global launch timestamp/threshold/history; lặp vẫn409 | API regression1 mới +32 pilot tests; UI join, chờ deadline thật, REVISE/PASS, F5/audit/lặp409 và launch cũ không đổi |
| FE: báo cáo nhiều chi nhánh cùng course bị trùng React key | Ưu tiên `courseId` chưa đủ định danh. Bổ sung identity theo branch+course/recipe/user, bỏ null | UI tái hiện console duplicate-key rồi retest không còn; số dòng/toàn bộ và lọc chi nhánh đối chiếu đúng |

Không sửa assertion để hợp thức hóa lỗi. Các lần dừng vì fixture đã có sales/đã học bù, base URL thiếu `/api/v1`, locator mơ hồ sau khi thêm search, hoặc readback dùng nhầm URL đều được giữ trong log; chỉ tính PASS sau khi sửa kịch bản và kiểm tra lại persisted state. K01 dùng graph C sạch, không điều chỉnh số dư/launch date để đạt chuỗi mong đợi.

## 3. Tính hợp lý nghiệp vụ

**P0 — bootstrap trainer cho SOP mới còn thiếu quy trình được phê duyệt.** Course UI mới/SOP5 có workshop bắt buộc nhưng không có trainer đạt chứng chỉ exact SOP; TM không thể phân người hợp lệ. Bộ chọn đã chỉ rõ lý do thay vì để chọn rồi409. Các luồng end-to-end dùng SOP13 có qualified trainer từ fixture có nguồn gốc; không seed thêm certificate cho SOP5 để vượt gate. Khi SOP đổi phiên bản, vấn đề này lặp lại. Nhóm cần quyết định train-the-trainer/R&D qualification, người phê duyệt, evidence và audit; không tự nới quyền/cấp chứng chỉ.

**P1 — quyền và lịch thi thực hành cần chốt chính sách.** Contract hiện tại: enrollment không thuộc lớp cũ cho phép TRAINER thực hiện practical bằng bản ghi chính mình upload; không bắt certificate giảng dạy exact SOP như workshop và không chặn đánh giá trước giờ hẹn. Lượt này đã quan sát đặt lịch tương lai rồi đánh giá ngay. Sai uploader vẫn bị403, video cũ409, self-assessment403. Cần quyết định có yêu cầu assessor assignment/qualification và giờ bắt đầu không; chưa tự đổi quy tắc.

Kho thiếu ghi nhận trước khi nhập là nghĩa vụ đối soát, không được tự trừ một lô nhập sau để che thiếu lịch sử. Đã phân biệt `UNRECONCILED`, số thực đếm, `COUNT_RECONCILIATION`, ngày bán và thời điểm nhập; correction muộn không viết lại tồn vật lý đã kiểm kê. Học bù đúng skill/SOP/cycle; hủy do máy không tự ghi học viên vắng. Hoàn thành workshop/lịch thi không cấp chứng chỉ.

## 4. Thiếu/dư/trùng và cải tiến nhỏ

Đã thay bộ chọn trainer first100 không giải thích bằng PeoplePicker có search/pagination/eligibility exact SOP, lý do disabled, giữ thao tác TM cấp teaching scope rõ ràng; không đổi quyền BE. Retest bàn giao, decline/reassign, concurrency và responsive/keyboard1440/768/390/360. Các menu Finance AI/Sensory chưa có chức năng hiện hành được ghi “chưa khả dụng” trước khi mở; không xóa route/tính năng hoặc gọi AI.

Lớp đào tạo cũ và workshop là hai mô hình khác nhau: lớp cũ giữ enrollment/attendance lịch sử; workshop PRODUCT có requirement/skill/cycle và prerequisite thi. Không coi hai trang là trùng để xóa. Hướng dẫn trang được bổ sung phân biệt. Cải tiến lớn còn thiếu là quy trình trainer đầu tiên và hướng dẫn chuyển tiếp đầy đủ khi phát hành SOP mới, không phải thêm module cho đủ số lượng.

## 5. Đề xuất cần nhóm quyết định

| Ưu tiên | Đề xuất | Ảnh hưởng cần duyệt |
|---|---|---|
| P0 | Train-the-trainer/R&D qualification có approval/evidence/audit | Gỡ vòng lặp SOP mới cần workshop nhưng trainer chưa có certificate; tác động phân quyền và cấp chứng chỉ |
| P1 | Assessor assignment/qualification và đánh giá sớm so với lịch | Đồng bộ trách nhiệm trainer workshop/practical, tránh lịch chỉ mang tính thông báo; không đổi vội dữ liệu đã cấp |
| P1 | Chính sách chuyển SOP/cycle khi đang học, chuyển branch/nghỉ việc | Phân biệt giữ lịch sử với nghĩa vụ mới, trách nhiệm chuyển giao và thông báo người tiếp nhận |
| P1 | POS theo biến thể/size khi cần tiêu hao đúng mix thực bán | Hiện báo cáo và sales dùng BASE có cảnh báo; thêm variant counts cần quyết định nghiệp vụ/doanh số đã chốt |
| P2 | Làm rõ lifetime/period của từng chỉ số đào tạo, tập trung lối vào lớp cũ/workshop | Tránh hiểu nhầm phạm vi số liệu; giữ chức năng lịch sử có mục đích riêng |

## 6. Regression và build

BE mới nhất: **632/632 API,485/485 domain**, pilot liên quan32/32. FE: **100/100 kiểm tra** (37 behavior +36 authoring +27 session), typecheck, lint, E2E TypeScript `e2e/tsconfig.json`, production build đạt. TEST_ONLY adapters chỉ là regression. Các UI pass có actual HTTP/PostgreSQL và persisted readback riêng; không lấy số request/route/viewport/test-unit làm số nghiệp vụ.

FE5180→API5120, Testing/schema26, DB `brewforge_test_743c51ba33214dff8421876ead43086d`; legacy mới dùng DB `brewforge_test_ce907c800e964232a9a838df425aee25`, dựng từ23 migration rồi nâng26, API5121/FE5181. Runtime/source/assembly hashes và process path có trong [runtime-final](evidence/sweep52-20261127/runtime-final.json); OpenAPI200/HEAD không được dùng thay bằng chứng build.

API5115 trên DB test cũ được resume bằng cùng build đã test, không seed/migrate lại; FE5177 giữ dữ liệu trình diễn. Recipe18/SOP18/course10, sales0 và decision pilot4 được đối chiếu trước/sau. Không restart API5113, không sửa `.env`/credentials thật/DB dùng chung, không stage/commit/push hay thay index/HEAD/merge state; toàn bộ local changes cũ được giữ. N02/N04 không gọi provider trong UI sweep. WebPush chỉ dùng tài khoản/profile/subscription mới riêng; media thật là file synthetic được upload/play/decode, không yêu cầu screenshot.

## 7. Tỷ lệ và ý nghĩa

| Thước đo | Kết quả mới |
|---|---|
| Inventory gốc54 ID | 50 PASS_LIVE_UI /54 =92,59%;1 BLOCKED_DATA;1 BLOCKED_DATA;1 BLOCKED_TIME;2 DEFERRED_BY_USER |
| Phạm vi đợt này52 ID | 50/52 =96,15%; còn W01/L02 |
| Demo chính, tập con | 16/17 theo điều kiện của17 ID, không cộng vào54 |
| Baseline trước lượt | 52/54, gồm bằng chứng lịch sử; giữ riêng, không cộng vào50 ca mới |

Sự giảm52→50 của lượt mới phản ánh **không kế thừa L02 và không thay W01 bằng fixture khác**, không phải phát hiện pilot thường bị hồi quy. Q02/N05/S01 lần này có bằng chứng UI mới; bốn source/SHA PASS_ISOLATED lịch sử vẫn giữ nguyên nhãn tại snapshot lịch sử.

## 8. Ca mở rộng ngoài54 ID

| ID riêng | Kết quả |
|---|---|
| EDGE52-UNIT-INTEGRITY | PASS_LIVE_UI sau sửa, có giữ FAIL_BE trước sửa |
| EDGE52-PILOT-EXISTING-LIVE | PASS_LIVE_UI sau sửa, gồm đủ hạn thật và launch history |
| EDGE52-FIRST-TRAINER | BLOCKED_DATA/chính sách cần quyết định, không bypass |
| EDGE52-PRACTICAL-RETAKE | PASS_LIVE_UI: fail/no-cert, sai uploader/recording, MOV retake/pass/F5 |
| EDGE52-SESSION-EXPIRY | PASS_LIVE_UI: JWT hết hạn thật, concurrent401/single-flight |
| EDGE52-IMPACT-CROSS-TRIGGER | PASS_LIVE_UI: hai trigger cùng course, hai dialog200/409/audit |

UX52-REPORT-ROW-IDENTITY, UX52-UNAVAILABLE-MENUS, UX52-TRAINER-PICKER, UX52-PICKER-RESPONSIVE đều đạt kiểm tra tương tác; không phải mẫu số nghiệp vụ mới và không đếm4 viewport thành4 ca. Các bổ sung này không đổi54/52.

## 9. Blocker và resume

**L02:** pilot2 của runtime mới `/rd-manager/pilots/2`, endDate03/12/2026. Chờ tự nhiên đến04/12/2026 00:00 UTC+7, mở lại UI, kiểm tra ENDED, đủ coverage/doanh số/certificate rồi review evaluation và ghi quyết định bằng UI; F5/new login, lặp409 và audit/snapshot. Không chỉ đổi assertion hoặc backdate trạng thái. Certificate/stock bổ sung nếu cần phải qua luồng hợp lệ; không ghi giả PASSED. Original normal pilot1 và original demo pilot4 được giữ.

**First trainer:** dùng course/SOP trong `trainer-picker-review.json` để thấy0 eligible; cần nhóm phê duyệt cơ chế qualification, không tự cấp chứng chỉ. N02/N04 chỉ resume khi người dùng mở lại phạm vi.

Resource IDs, runId, checkpoints, log lỗi/retest và cách phân biệt prerequisite/readback nằm trong `D:/capstone/BrewForge-task-artifacts/SWEEP52_20261126T154057Z`. Không chạy lại toàn suite mutation trên graph đã hoàn tất: đọc checkpoint/ID trước, ưu tiên test resume hoặc cấp graph mới với prefix mới. S01 đã PASS bằng network native mới, ba native experiment cũ không tạo được đúng mất-response vẫn được giữ; key/file không bị thay để ép PASS. Các tổ hợp unhappy chưa có môi trường gây lỗi thật được ghi là chưa chạy, không mock để lấp coverage.

## Chốt bổ sung ngày 28/11/2026

W01 BLOCKED_DATA trên đúng course5/SOP5: author/return/revise/publish và roster hai học viên đã qua UI nhưng không có trainer đủ điều kiện. Thành công trên source13 là bằng chứng riêng, không thay thế bàn giao cùng graph. Demo chính mới16/17; baseline lịch sử17/17 giữ nguyên.

Đã sửa thêm BE: sau phát hành SOP mới, certificate NEEDS_RECERT nhưng kho vẫn báo phục vụ được. Projection phục vụ nay chặn NEW recipe khi MinCertifiedStaff>0 và CoverageMet=false; giữ ngoại lệ EXISTING BR36, lịch sử và số dư. Bằng chứng trước FAIL_BE và UI retest/F5 sau sửa giữ riêng.

Đã sửa thêm FE: file sai loại/kích thước báo nhầm chưa xác nhận kết quả. Validation cục bộ dùng ApiError400, lỗi đúng field/focus/aria và giữ draft. UI không file/rỗng/sai loại/quá200MiB không POST; file giả nhận BE400 thật; thay MP4 thật201/play/F5. Tổng3 lỗi BE,2 lỗi FE đã sửa.

Cải tiến thứ ba: kho có nút “Thử lại tải kho” và cảnh báo dữ liệu cũ; timeout GET30s/offline giữ draft, reconnect không mutation. Hai cải tiến khác là trainer picker có tìm kiếm/phân trang/eligibility và nhãn menu chưa khả dụng. Không generic retry mutation.

Auth bổ sung UI thật: refresh200 đến muộn sau logout và đăng nhập role/branch khác trong cùng SPA không phục hồi token cũ; Auth.Me500 thật từ DB test riêng, phục hồi bằng nút thử lại. Quality legacy dùng fixture trước migration020 có nguồn gốc, không phải snapshot production: CLOSED giữ nguyên không sinh nghĩa vụ; OPEN sinh LEGACY PENDING qua migration thật; start/close409/waiver cần lý do/close/F5 qua UI. SQL/manifest giữ trong evidence/quality-legacy. Không gọi email/AI.

Ngoài54 ID có16 ID mở rộng:15 PASS_LIVE_UI,1 BLOCKED_DATA; gồm5 UX interaction không phải mẫu số nghiệp vụ. Bổ sung EDGE52-SOP-CONSUMERS, EDGE52-AUTH-5XX-RECOVERY, EDGE52-MEDIA-BOUNDARIES, EDGE52-AUTH-PENDING-IDENTITY, EDGE52-QUALITY-LEGACY, UX52-INVENTORY-READ-RECOVERY. Kết quả/SHA trong ledger; không đổi mẫu số54/52.

Ngày28 đã khôi phục và kiểm tra lại FE5177→API5115 (demo), FE5180→API5120 (sweep), API5121 (legacy), schema26. Hai smoke UI read-only đạt, không cộng ca mới; API5113 không bị thao tác. Quality legacy DB bda508420b8c4bc79f66142299ca3eb2 được giữ offline; API5121 phục hồi DB ce907c800e964232a9a838df425aee25. Hash build/source và process mới có trong runtime-final.json.

Chưa chạy mọi tổ hợp5xx/timeout cho từng mutation, mọi provider/file boundary hay mọi interleaving; không nâng các nhánh này thành UI PASS bằng unit/API test. W01 cần quyết định qualification trainer đầu tiên; L02 resume04/12/2026 00:00 UTC+7.

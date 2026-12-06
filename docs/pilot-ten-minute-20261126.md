# Pilot trình diễn10phút và tỷ lệ nghiệm thu —26/11/2026

[Tỷ lệ và54 ca nghiệp vụ có điều kiện đạt](acceptance-rates-20261126.md) · [Inventory máy đọc](evidence/acceptance-business-inventory-20261126.json) · [Bằng chứng pilot mới](evidence/pilot10-20261126.json).

## Phạm vi và nguyên tắc tính

Before dựa trên evidence UI follow-up trước đợt này: demo chính16/17=94,12%, inventory30/54=55,56%. Mẫu số17 đã gồm yêu cầu mớiP10; bộ K/W riêng trước yêu cầu mới là16/16. Alias được gộp, tám role thành một ca auth;154 menu,256 URL, viewports và số tests không được coi là ca nghiệp vụ. NOT_RUN/BLOCKED/thiếu evidence vẫn ở mẫu số. Đây là **tỷ lệ nghiệm thu của inventory hiện tại**, không phải phần trăm phát triển/toàn sản phẩm. After đạt demo17/17=100%, inventory31/54=57,41%; chỉ tăng P10 sau browser result mới. Bốn ledger cũ actual UI/HTTP/DB giữ nhãn PASS_ISOLATED và được tính ở mức yêu cầu của inventory, không coi là bốn lượt UI mới. Xem snapshot, nguồn gốc và phép tính sơ bộ đã được thay thế ở trang tỷ lệ. Quy tắc ảnh audit vẫn tùy chọn, không sửa trong đợt này.

## Cơ chế trước và sau thay đổi

Pilot thường lưu `DateOnly StartDate/EndDate`. `PilotProgram.EndIfDue(DateOnly)` kết thúc khi ngày kinh doanh hiện tại lớn hơn EndDate, tức sau ngày cuối theo UTC+7. `PilotEndScheduler` mặc định15phút gọi `PilotService.EndDueAsync`; List/Get/Readiness/Evaluation/Decision cũng gọi EndDue trước xử lý nên không phải đợi scheduler. UI chỉ hiện quyết định khi BE trả ENDED. Sales lưu tổng theo branch+món+ngày, evaluation tính daily coverage, ly/ngày/chi nhánh, tỷ lệ với control và retention theo ngày. Không có cơ chế demo10phút cũ để tái sử dụng.

Chế độ mới dùng cùng lifecycle DRAFT→RUNNING→ENDED→decision và gate mở bán. `is_demo` mặc địnhfalse; `demo_started_at/demo_ends_at` nullable UTC. Start demo ghi server time và deadline chính xác+10phút, thay ngày chạy bằng ngày kinh doanh của server lúc Start. Draft không tiêu thời gian. Demo chỉ dùng tiêu chí ABSOLUTE của tổng ngày trên món/nhánh riêng và bắt buộc tổng đầu kỳ0; Start từ chối nếu10phút sẽ đi qua ranh giới ngày kinh doanh. RELATIVE/RETENTION bị từ chối vì daily totals không đo được hai nửa10phút. Không tự cho evaluation PASS.

UI hiển thị nhãn demo, start/end UTC+7, countdown, trạng thái và các panel readiness/evaluation hiện hữu. Đồng hồ dựa trên `serverNow` cùng hạn đã lưu; chỉ dùng cho hiển thị. Một timeout đến deadline+200ms invalidate/refetch dữ liệu BE; UI không tự gán ENDED. F5/tab/login lấy cùng deadline. EndDue trên GET/Decision bảo đảm scheduler tắt/chậm cũng không phải đợi ngày hôm sau. Advisory lock bảo vệ EndDue và từng quyết định/start; transition END/notices và DECIDE chỉ ghi một lần.

**Ý nghĩa số liệu:**5ly trong bài demo là tổng ngày kinh doanh của branch+món riêng, có baseline0 khi Start. Không gọi đó là5ly phát sinh đúng trong10phút và không quy đổi thành ly/giờ. Dữ liệu sales vẫn có thể được sửa theo contract ngày; decision giữ snapshot evaluation tại thời điểm ghi như pilot thường. Update draft dùng cùng per-pilot lock với Start để một request đã đọc DRAFT không thể ghi đè tiêu chí sau khi Start commit. Không dùng số liệu này để kết luận hiệu suất vận hành production.

Pilot thường1 của follow-up vẫn26/11–03/12/2026, RUNNING/decisionnull, `isDemo=false`, mốc demo null; migration026 không backfill/chuyển lịch hay tiêu chí. Không đổi đồng hồ, backdate, ép ENDED hoặc hạ gate quyết định. LIVE ở branch pilot là thử bán; ROLLOUT mới là quyết định lập kế hoạch các nhánh khác, mỗi nhánh vẫn phải đủ chứng chỉ và go-live thành công.

## Bật/tắt và môi trường

Runtime nghiệm thu: FE5177/API5115, Testing, DB `brewforge_test_e17fae8b4f4d4c56aee66f63e907932a`, schema26. Dataset cũ riêng không bị migration. Không restart API5113, sửa `.env` thật, stage/commit/push hoặc mutation DB dùng chung.

`PilotDemo:Enabled` mặc địnhfalse. BE chỉ bật nếu đồng thời Testing/Development, PostgreSQL loopback và database khớp `brewforge_test_[a-f0-9]{32}`. Production hay DB không thuộc phạm vi này vẫn tắt ngay cả khi cấu hìnhtrue. `GET /api/v1/pilots/capabilities` chỉ RD_MANAGER được đọc, trả hỗ trợ/duration10; FE chỉ hiện lựa chọn khi BE hỗ trợ. POST/PUT/Start demo vẫn kiểm policy phía BE; không dựa vào việc FE ẩn field. Normal pilot không bị chặn khi demo tắt.

Trong test host chính thức, đặt biến **process** trước khi khởi động (không ghi `.env`):

```powershell
# root D:/capstone/BrewForge; chỉ khi đúng host test5115 đã tắt
$env:PilotDemo__Enabled='true'
$env:BREWFORGE_DEMO_ARTIFACTS='D:/capstone/BrewForge-task-artifacts/ui-acceptance-20261126'
# BREWFORGE_TEST_DB trỏ PostgreSQL loopback test đã xác minh; dùng Command Timeout=120 nếu I/O chậm
dotnet run --project backend/tools/BranchWorkshopDemo --artifacts-path D:/capstone/BrewForge-task-artifacts/pilot-demo-host-new -- resume
```

Tắt cho lần khởi động sau: `Remove-Item Env:PilotDemo__Enabled -ErrorAction SilentlyContinue` hoặc đặtfalse. Không restart host đang có buổi trình diễn chỉ để đổi cờ. Pilot đã tồn tại vẫn đọc/kết thúc theo hạn server; cờ tắt chặn tạo/bật/Start demo mới.

Migration026 thêm cột/check tương thích, idempotent theo cơ chế dự án chạy lại scripts. Chỉ áp dụng trên DB UUID nêu trên và DB tạm của tests. Hash script và runtime DLL được ghi trong evidence. Source hiện223 operations/302 types; authorization matrix được cập nhật cho capabilities.

## Kịch bản người trình diễn dưới60phút

Danh tính fixture: `rdmanager` (RD_MANAGER), `branchmgr` (A/B01), `branchmgr2` (B/B02). Tài khoản test dùng mật khẩu fixture của dự án, không dùng credential thật. Manifest `D:/capstone/BrewForge-task-artifacts/ui-acceptance-20261126/pilot10ready-fixture.json` chứa đúng recipe/SOP/course/code sẵn sàng. Chứng chỉ lịch sử, PRODUCT đã duyệt, vật tư và máy là prerequisite fixture có nguồn gốc, không cần học lại trong10phút. Không chọn recipe16/17 đã dùng ở các lần nghiệm thu; dùng **recipe18/SOP18/course10, codeTA8928EEC9 trong manifest ready** để có baseline0.

| Thời gian dự kiến | Role / trang / thao tác | Kết quả cần thấy |
|---|---|---|
| Phút0–2 | RD_MANAGER → Thử nghiệm thị trường; tạo mới | Chọn recipe/SOP trong manifest ready, tên riêng theo run; “Chế độ pilot” → “Pilot trình diễn ·10phút”; ngày hôm nay; nhân viên tối thiểu1; chi nhánhA; ABSOLUTE=5ly/ngày/nhánh |
| Phút2–5 | Lưu draft, mở chi tiết/readiness và giải thích điều kiện | Nhãn demo; coverage đạt1; chưa có start/end timestamp. Draft không làm mất thời gian; tổng ngày riêng không phải số ly10phút |
| Khi sẵn sàng | RD_MANAGER → Bắt đầu thử nghiệm → xác nhận | RUNNING; “Kết thúc lúc … UTC+7”; deadline server+600giây. Ghi giờ này cho người theo dõi |
| Trong10phút chạy | RD_MANAGER chọn chi nhánhA → Mở bán → xác nhận | Pilot branch LIVE sau gate; chưa có ROLLOUT |
| Trong10phút chạy | Context A đăng nhập `branchmgr` → Kho chi nhánh | Đủ nguyên liệu/máy; món phục vụ được. Nếu bị chặn, đọc lý do và khắc phục trước nhập sales |
| Trong10phút chạy | A → Doanh số → Thêm mới, đúng món/ngày,5ly → lưu; mở Kho/F5 | Một daily total5, ledger/stock trừ theo SOP; không suy toàn bộ lô dùng thực tế từ ước tính FEFO |
| Trong10phút chạy | RD_MANAGER → detail/readiness/evaluation; F5 hoặc tab đăng nhập khác | Tổng5, ABSOLUTE đạt; cùng hạn kết thúc. Không có nút Ghi quyết định sớm |
| Tại deadline | Giữ trang mở, BE refetch tự nhiên | ENDED do BE xác nhận; evaluation đủ dữ liệu/PASS thực, không chỉnh giờ/ép trạng thái |
| Phút15–20 | RD_MANAGER → Ghi quyết định → ROLLOUT, ghi note → lưu/F5 | Một decision ROLLOUT đã lưu cùng snapshot; nút không còn để gửi lại |
| Phút20–25 | RD_MANAGER chọn chi nhánhB → Mở bán → xác nhận; context `branchmgr2` mở Sẵn sàng & mở bán, Kho/F5 | B đủ chứng chỉ, go-live thành công, LIVE và phục vụ được. ROLLOUT một mình chưa phải B LIVE |

Dự phòng25–60phút cho giải thích, đổi tài khoản và xử lý nhầm lựa chọn; không có bước học/thi kéo dài trong cửa sổ pilot. Nếu dùng cùng món/ngày lần nữa sau khi có sales, baseline sẽ chặn Start; chuẩn bị run/món mới, không xóa/reset sales để tái tạo bằng chứng.

Chuẩn bị run mới mà không đụng listener5115: test tool hỗ trợ `resume prepare-pilot10 prepare-only pilot-run=pilot10next`. Dùng cùng manifest UUID đã xác minh, build artifacts mới; `prepare-only` giữ guard loopback/UUID/thư mục test, dùng TestServer nội bộ và thoát, không mở cổng hay tạo pilot. Nó tạo SOP/course/chứng chỉ/vật tư còn thiếu theo checkpoint riêng; script không cấp chứng chỉ cho learner demo trước đây. Sau đó đọc manifest `pilot10next-fixture.json` và tạo pilot qua UI.

## Bằng chứng và lệnh chạy

Lượt mới `pilot10b` bắt đầu server **26/11/2026 13:35:53.392450Z (20:35:53 UTC+7)**; hạn **13:45:53.392450Z (20:45:53 UTC+7)**. Pilot4 đã ENDED/ROLLOUT; nhánh pilotB/B02 rồi nhánhA/B01 đều LIVE qua UI. Tổng thực611,543giây, thao tác tạo/start/sales ban đầu12,472giây; cửa sổ server600giây; phần xác nhận/decision/go-live sau hạn hoàn tất13:46:00.790Z. Hai decision đồng thời200/409, END1/DECIDE1. Nhãn observedEndedAt trong raw result là timestamp hoàn tất assertion, không phải phép đo scheduler. Kết quả chi tiết nằm trong evidence mới; không dùng lượt đã bị suspend4giờ để chứng minh lời hứa dưới60phút.

Test coverage gồm: unit ngay trước/đúng/sau deadline và only-once; API config mặc định tắt/direct request, role, draft trì hoãn, freeze, lazy END concurrent, decision race/repeat/audit1, normal-calendar boundary; browser real600giây, F5/tab, sales/stock/evaluation, early denial, race/ROLLOUT/nhánh khác; browser normal pilot1 và ready draft readiness/cancel để trả món về trạng thái có thể tạo pilot mới.

Các lần lỗi được giữ riêng: helper fixture serialize enum unit thay string, asset null/duplicate (sửa chuẩn bị idempotent, không nới gate); assertion nhầm `ledger` thay `entries`; suspend môi trường làm browser4,3giờ và DB connection failures; test clock toàn app làm token expired (đổi sang clock riêng PilotService), clock test trả offset+7 thay UTC (sửa đúng contract TimeProvider); khởi tạo DB timeout30s khi I/O chậm (dùng config test120s). Không xóa log thất bại hay coi các lần ấy là PASS.

```powershell
# frontend, FE5177 thật và BE5115 thật
$env:E2E_PILOT_TEN_MINUTES='true'
$env:E2E_PILOT_RUN='pilot10b' # Không lặp mù run đã ROLLOUT; tạo fixture/run riêng trước
$env:E2E_BASE_URL='http://localhost:5177'
$env:E2E_API_BASE_URL='http://localhost:5115'
npx.cmd playwright test e2e/pilot-ten-minute.spec.ts
npx.cmd playwright test e2e/pilot-ready-regression.spec.ts
npm.cmd run typecheck
npm.cmd run lint
npx.cmd tsc --project e2e/tsconfig.json --noEmit
npm.cmd test
npm.cmd run build
# root; mỗi lệnh dùng DB UUID test riêng
dotnet test backend/tests/BrewForge.Domain.Tests --artifacts-path D:/capstone/BrewForge-task-artifacts/pilot-domain-new
dotnet test backend/tests/BrewForge.Api.Tests --artifacts-path D:/capstone/BrewForge-task-artifacts/pilot-api-new
```

Không lặp `pilot-ready-regression` nếu một người khác đang dùng đúng SOP ready để trình diễn. Test này tạo và hủy một draft trước khi Start để kiểm readiness và để version rảnh cho người trình diễn, không chạy/cancel pilot của người khác. Các trường hợp thiếu evidence còn lại (calendar decision03/12, providers, CRUD/report ngoài ca chính) giữ trong mẫu số ở báo cáo tỷ lệ.

## Kết quả kiểm tra cuối lượt

- API full624/624, failed0/skipped0,7phút20giây trong `pilot10-api-verified.log`; không dùng các lượt539failure do DB startup timeout làm pass. Test clock chỉ thay PilotService trong tests, không thay auth/browser clock. Sau rà soát thêm race Update/Start, targeted36/36 mới qua trên source cuối (normal/demo/authorization,1phút12giây); không cộng vào624 như test độc lập. Browser600giây dùng binary trước bổ sung lock Update, giữ hash riêng; final host được build/restart trên cùng DB test, kiểm read-only smoke riêng.
- Domain485/485, failed0/skipped0 (`pilot10-domain.log`), gồm ba biên deadline mới.
- FE100 adapter checks, typecheck/lint/E2E TS/build qua (`pilot10-fe-final.log`); hợp đồng223 operations/302 types.
- Browser1/1 đủ10phút (`pilot10b-browser.log`), normal/ready draft1/1 (`pilot10-ready-ui.log`), retries0/không skip trong hai lệnh đã chọn. Không chạy mù các mutation cũ trên dataset đã hoàn tất.
- Ready recipe18 chưa có sales; preflight GET đã kiểm nguyên liệu hết hạn/đơn vị/tồn đủ5ly và loại máy WORKING ở cả A/B **trước khi người trình diễn Start**. GET khả năng phục vụ có thể lưu audit quan sát; preflight không ghi doanh số/tồn/chứng chỉ. Coverage đúng SOP đã có ở cả hai nhánh. Lô shared khác có thể được tiêu hao theo FEFO; không đòi chứng minh đã dùng đúng một lô vật lý.

## Thời lượng thực và trạng thái bàn giao

Timer trong spec bắt đầu sau khi đăng nhập bốn context. Tạo draft/Start/nhập sales/đối chiếu đầu tiên mất12,472giây kể từ timer; cửa sổ server đúng600giây; phần xác nhận ENDED/decision và nhánh thứ hai hoàn tất khoảng7,398giây sau deadline. Tổng timer611,543giây. Playwright báo toàn bài khoảng10,4phút, bao gồm đăng nhập/thiết lập browser; không có số đo tách riêng từng login. Đây là lượt thực đủ10phút, không phải test clock. Với kịch bản người dùng có thêm giải thích, dự trù25phút và còn35phút đệm.

Final host `pilot10-final-runtime` giữ FE5177/API5115/Testing ready26, capability demo bật, cùng DB UUID. Browser600giây chạy ở binary `pilot10-resume-build`; sau đó chỉ tăng bảo vệ freeze bằng lock Update/Start. Targeted36/36 và smoke read-only1/1 kiểm bản cuối; hash hai binary được tách trong JSON, không gọi smoke là chạy600giây lần nữa. Lint/E2E TypeScript sau file smoke cũng qua, không cần chạy lại toàn mutation suite. Smoke đầu bị giữ dialog do chưa accept native discard-confirm; harness đã accept qua dialog event và retest1/1, không sửa hành vi lưu draft.

Ready draft check đã hủy trước Start để version18 rảnh: người trình diễn vào Tạo mới và dùng `TA8928EEC9`, không chọn pilot4 đã kết thúc. Các nhánh ngoài A/B được ROLLOUT lập kế hoạch PREPARING nếu active; không tuyên bố chúng LIVE. Hai outcome REVISE/DISCONTINUE theo lịch vẫn BLOCKED_TIME trong inventory,21ca khác chưa đủ bằng chứng UI. Bốn proof cũ được tính ở mức actual UI/HTTP/DB dù nhãn gốc PASS_ISOLATED; không tuyên bố đã gọi Cloudinary lại trong đợt này.

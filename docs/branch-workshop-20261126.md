# Kho chi nhánh và workshop — lượt triển khai 26/11/2026

> **Lượt mới pilot10phút:** [kịch bản/evidence](pilot-ten-minute-20261126.md), [tỷ lệ inventory đã đối chiếu](acceptance-rates-20261126.md). Demo17/17; inventory31/54 ở đúng mức bằng chứng yêu cầu. Pilot4 đã ROLLOUT/hai nhánh LIVE trong611,543giây; pilot thường1 chờ03/12 giữ nguyên. Các số/mức chưa chạy trong báo cáo này thuộc snapshot lịch sử, không tự thay bằng kết quả mới.

> **Follow-up UI mới:** [nghiệm thu K01–K06, W01–W06 và hồi quy theo role](branch-workshop-ui-followup-20261126.md), [inventory](branch-workshop-ui-inventory-20261126.md), [evidence mới](evidence/branch-workshop-ui-followup-20261126.json). W05a–e nay có từng ca UI độc lập; học viên vắng đã tự đề nghị thi sau bù. Lượt mới dùng DB UUID khác, cuối940ml/certificate12; demo cũ bên dưới giữ870ml/certificate11. API622/622/Domain482/482/FE100 đã chạy mới,222 endpoints. Các kết quả/phạm vi bên dưới là lịch sử triển khai.

Run: `BRANCH_WORKSHOP_20261126`. Chỉ API5115 / FE5177 / PostgreSQL UUID riêng. Công việc này không triển khai hoặc restart API5113, không sửa `.env`, không stage/commit/push. Giữ thay đổi tài liệu có trước và index của ba repository.

## Phạm vi đã nối từ BE đến FE

| Đã có trước thay đổi | Tái sử dụng | Mở rộng |
|---|---|---|
| Sales/POS lưu tổng ngày; StockService tính tiêu hao khi lên báo cáo, chưa có sổ lô trừ tồn | Business key, replace/idempotency, định mức SOP và báo cáo hai mốc | Trigger ghi chênh lệch một lần; báo cáo đọc cùng căn cứ đã chụp, không trừ lần hai |
| Danh mục loại máy, SOP từng bước, branch launch LIVE | Yêu cầu máy và lịch sử phiên bản | Tài sản tại chi nhánh, nhiều lý do tạm ngừng, kiểm tra khẩu phần/biến thể |
| Course/Enrollment/quiz/practical/video/certificate và in-app | Lượt học, phân quyền, thi và cấp chứng chỉ hiện hữu | Requirement snapshot, lịch chờ trainer, roster, điểm danh/kỹ năng, học bù/gate |

- Kho/quầy có lô, hạn dùng, đơn vị cơ sở, nhập hàng, tiếp quầy, hao hụt/hủy, kiểm kê, điều chuyển đang đi/thực nhận thiếu. Lịch sử có người ghi, thời điểm, lý do và tham chiếu nguồn. Hạn dùng còn hiệu lực hết ngày ghi trên lô, theo ngày Việt Nam.
- Tài sản thiết bị tách khỏi loại thiết bị SOP. Báo hỏng/bảo trì/sử dụng lại có xác nhận; chuyển thiết bị sang chi nhánh khác đưa về chờ kiểm tra. Hai máy cùng loại được khai báo là hai tài sản phù hợp; không tự coi loại máy khác là tương đương.
- Khả năng phục vụ tính riêng theo chi nhánh + SOP đang LIVE, cộng nguyên liệu qua mọi bước và kiểm tra mọi loại máy cần dùng. Nhiều lý do chặn được giữ cùng lúc; gỡ một lý do không bỏ qua lý do khác. Quầy thiếu nhưng kho còn có hướng dẫn tiếp quầy. Đây là trạng thái trong BrewForge, không phải xác nhận đã dừng trên POS ngoài.
- Nhập doanh số thủ công, CSV và XLSX cùng ghi một `sales_record` theo chi nhánh + món + ngày. Trigger PostgreSQL ghi tiêu hao trong cùng transaction; application lock chung tuần tự hóa nhập/sửa/import trước khi đọc bản ghi. Không có giỏ hàng hay thanh toán mới.
- Căn cứ định mức được chụp theo từng nguyên liệu và bản ghi bán. Sửa tăng ghi thêm chênh lệch; sửa giảm hoàn theo phân bổ gốc, có `reversesId`. Phân bổ bán hàng là **ước tính FEFO**, không phải xác nhận lô barista đã dùng. Lô hoàn đã hết hạn vẫn không khả dụng.
- Thiếu tồn vẫn giữ doanh số hợp lệ và ghi `UNRECONCILED`; không tạo lô/tồn giả. POS trước hoặc trong ngày một kỳ kiểm kê đã chốt ghi đối soát liên kết biên bản, không tự trừ lại tồn hiện tại. Tổng theo ngày không xác định được trước/sau một lần đếm trong ngày: phần này cần đối soát, không được coi là phép đo tại quầy.
- Báo cáo hai mốc dùng định mức đã chụp cho doanh số mới, giữ fallback SOP lịch sử cho dữ liệu cũ. Workshop, hao hụt đã ghi và điều chuyển được tách riêng khi tính chênh lệch bán hàng. Đổi SOP trong cùng ngày phát sinh ghi chú cần đối soát; chính sách hiện hữu vẫn chọn phiên bản của ngày qua lịch sử launch và giữ phiên bản của bản ghi đã tồn tại.
- PRODUCT có danh sách workshop: tên, kỹ năng, thời lượng, bắt buộc/tùy chọn, tiêu chí, checklist trọng yếu và học phần chuẩn bị tùy chọn. Tác giả chuyển yêu cầu lập đợt đầu cho quản lý đúng chi nhánh qua in-app notice. Lịch nháp được để trống giờ/phòng/địa chỉ; lịch chính thức phải đầy đủ.
- Quản lý chi nhánh chọn nhiều enrollment hiện hành; quản lý đào tạo phân công; trainer nhận/từ chối; từ chối giữ roster. Có khóa chống vượt sức chứa, kiểm tra trùng lịch, SOP certificate và phạm vi dạy. Không đổi chi nhánh của tài khoản trainer để phân công.
- Điểm danh, checklist kỹ năng và kỳ thi thực hành lưu riêng. Gate workshop được kiểm tra tại đặt thi, upload video và ghi kết quả thi; điều kiện lý thuyết/quiz, video, người chấm và không tự chấm hiện hữu tiếp tục áp dụng.
- Học bù phải cùng requirement, khóa, phiên bản SOP và lượt học. Enrollment reset giữ ID nhưng đổi `enrolledAt`: participant lưu `cycleStartedAt`, nên điểm danh/kỹ năng lượt cũ không mở thi cho lượt mới. Các requirement đã chụp được giữ theo chương trình của enrollment; khóa/enrollment cũ không tự nhận thêm yêu cầu workshop.

Kích cỡ dùng `RecipeVariant.Apply` hiện hữu để tính riêng lượng cần/đủ và nguyên liệu được bỏ. Tổng doanh số hiện không có phân bố kích cỡ: sổ bán giữ khẩu phần chuẩn, thêm `VARIANT_MIX_REVIEW` và nhãn ước tính cần đối soát; không khẳng định đã biết size thực bán. `observedSince` là lần BE ghi nhận trạng thái hiện tại, lưu qua AuditLog và giữ sau F5; UI ghi “Ghi nhận trạng thái từ”. Đây không phải thời điểm hết hàng vật lý được suy đoán. Trạng thái được tính lại theo ngày nghiệp vụ mỗi lần đọc, kể cả không có giao dịch.

Giảng viên được cấp phạm vi dạy chi nhánh khác đọc đúng buổi được phân công, nhận buổi, chấm roster và ghi thực dùng tại chi nhánh của buổi. Các truy vấn này kiểm tra người phụ trách trước khi bỏ bộ lọc chi nhánh; tài khoản không bị chuyển chi nhánh. Phạm vi workshop không tự cấp thêm quyền chấm thi thực hành ngoài quy tắc cũ.

Workshop dùng Course/Enrollment/Certificate/notifications hiện có. Lịch đề xuất chờ trainer dùng `WorkshopSession` riêng vì `TrainingSession` cũ bắt buộc có trainer ngay khi tạo; không đổi contract lớp cũ để giả trạng thái chờ phân công.

## Migration và dữ liệu cũ

Triển khai theo thứ tự:

1. `024_branch_inventory.sql`: lô, sổ biến động, định mức bán đã chụp, tài sản, lý do dừng, điều chuyển, khóa idempotency; trigger kế toán bán hàng.
2. `025_workshops.sql`: yêu cầu/chụp yêu cầu theo enrollment, lịch/roster, phạm vi dạy, tổng thực dùng, cycle của participant; trigger chụp yêu cầu cho enrollment mới.

Cả hai script chạy lại được. Chỉ số đếm gần nhất trước nâng cấp được đánh dấu `REVIEW`, không tự điền lô/hạn. Phiếu nhập và biên bản cũ giữ nguyên; không hồi tố trừ toàn bộ doanh số cũ. Quản lý phải kiểm nhận lô/hạn/số thực đếm qua UI, hoặc hủy phần không dùng được. Kiểm nhận có lịch sử và biên bản đếm, không ghi thêm phiếu nhập hàng giả. Không tự chạy script này lên DB dùng chung.

## Bằng chứng nghiệm thu của lượt này

| Case | Kết quả | Bằng chứng cụ thể |
|---|---|---|
| K01 chính | PASS_LIVE_UI | Nhập tay 10 ly × 180 ml: 2.000 → 200 ml; sửa 11 ly: 20 ml, tạm ngừng; tiếp 1.000 ml: 1.020 ml, phục vụ lại. F5/API đọc lại; 1440/768/390/360 không tràn. |
| K02 import | PASS_LIVE_UI | CSV có dòng lỗi; mô phỏng mất phản hồi sau server commit; retry cùng key trả replay, không trừ thêm. Thay tổng 12 → 9 → 11 qua CSV/XLSX, nhập lại XLSX cùng tổng không trừ thêm. Sau workshop, số quầy trở lại 870 ml; một bản ghi ngày/món, đúng SOP12. |
| K02 concurrent | PASS_ISOLATED | Hai PUT sửa tổng đồng thời, khóa chung trước đọc; tổng tồn khớp tổng ly cuối. POS replay/replace và XLSX hồi quy chạy trên PostgreSQL riêng. |
| K03 | PASS_LIVE_UI + PASS_ISOLATED | UI: lô hết hạn không dùng được; nhập mới mở món, hủy lô hết hạn bấm đôi chỉ một lần. Báo hết ở A dừng món sữa, không dừng Espresso A hoặc món sữa B; kho còn gợi ý tiếp quầy. Test riêng: thiếu160 không tạo tồn; sửa giảm hoàn đúng nguồn; số đếm100 không đổi khi sửa ngày đã chốt; FEFO hai hạn khác nhau. |
| K04 | PASS_LIVE_UI | A xuất600, B chưa có tồn khả dụng khi đang đi; B nhận550, thiếu50 được giữ. A nhận thay B trả404; bấm đôi nhận không tăng tồn. F5/API đọc lại. |
| K05 | PASS_LIVE_UI | Hai tài sản cùng loại: hỏng một vẫn phục vụ, hỏng máy cuối dừng. Sửa một nhưng còn báo hết nguyên liệu vẫn dừng; gỡ đúng lý do mới mở. |
| K06 | PASS_LIVE_UI | Tổng workshop 200 → gửi lại 200 → sửa 150 ml: quầy 1.020 → 820 → 820 → 870 ml; doanh số không đổi. |
| W01/W02 | PASS_LIVE_UI | Tạo hai yêu cầu qua màn hình khóa; chọn hai học viên ở chi nhánh; phân công, từ chối, phân công lại và nhận. Roster giữ nguyên; giờ/phòng/địa chỉ hiển thị cho học viên. |
| Lịch nháp / handoff | PASS_LIVE_UI | Tạo PRODUCT nháp, gửi quản lý chi nhánh qua in-app, mở đúng liên kết; lưu buổi chưa có giờ/phòng/địa chỉ, F5 vẫn DRAFT. Bốn kích thước qua. |
| W03 / PRODUCT trực tiếp | PASS_LIVE_UI | User16 `wkdirect_mwwvtbkd` không có certificate INDUCTION, roster và bài đầu qua UI; workshop chuẩn bị bằng API chính thức. Hoàn tất bài/quiz, đặt thi, upload MP4 và chấm qua UI → enrollment10/certificate11 VALID/SOP13, đúng người sau F5/đăng nhập mới. Enrollment5/certificate10 cũng qua luồng UI. |
| W04 | PASS_LIVE_UI | Enrollment6 vắng buổi bắt buộc, UI chỉ buổi thiếu và BE trả 409 WORKSHOP_REQUIRED; học bù buổi3, đạt kỹ năng, gate mở. |
| W05 | PASS_ISOLATED | Có mặt nhưng thiếu `Clean` vẫn bị chặn; chấm đủ mới mở. Pending giữ chờ xác nhận; EXCUSED yêu cầu bù; hủy do máy hỏng không tính vắng và không cho chấm. Khác SOP/chương trình bị từ chối; quá sức chứa, trùng học viên/trainer, thiếu certificate bị chặn. Video/kỳ thi vẫn bắt buộc. |
| Retake cycle | PASS_ISOLATED | Quiz trượt3 lần → khóa → TM reset cùng enrollmentID. Workshop lượt cũ không mở gate; chấm lại roster cũ trả409. Certificate người đã đạt giữ VALID. |
| W06 upgrade pre024 | PASS_LIVE_UI + PASS_LIVE_API | Fixture thật được tạo/seed ở schema23 trước khi áp024/025, không reseed. Enrollment1 giữ gate rỗng; certificate4 giữ VALID. UI kiểm nhận REVIEW500/hạnnull → STORE450 còn hạn. SQL đọc lại: phiếu nhập vẫn1, biên bản cũ vẫn500, REVIEW0; không bịa phiếu nhập. |
| Form / bàn phím | PASS_LIVE_UI | Mobile390, reduced motion; Tab sang trường kế tiếp; phiếu sai đơn vị trả400, focus lỗi, draft giữ sau lỗi/refetch. |
| Từng tổ hợp âm W05 trên UI | NOT_RUN một phần | Đã chạy UI máy hỏng/hủy/giữ roster, chưa bấm riêng mọi tổ hợp âm còn lại. Bộ API W05 kiểm tra pending, EXCUSED, CANCELLED, khác SOP/chương trình, sức chứa, trùng học viên/trainer và thiếu certificate; đã qua trong lượt final621, kết quả cuối ở evidence. Không có snapshot DB sản xuất, kiểm chứng upgrade dùng fixture cô lập trước024. |

Video kiểm thử là MP4 tổng hợp có nội dung thực, không phải minh chứng năng lực con người. Chứng chỉ trainer chuẩn bị ban đầu là fixture lịch sử của test harness; chứng chỉ học viên10/11 đi qua API/UI thật. Trainee seed có sẵn INDUCTION, vì vậy chứng minh PRODUCT trực tiếp sử dụng user16 mới, không dùng giả định về tài khoản seed. Không giả clock để chờ workshop hoặc pilot.

Các lượt lỗi giữ nguyên log: assertion của test dùng201/200 sai, locator cũ, lỗi Npgsql offset+07, migration chưa chạy lại được, health/schema/route matrix cũ; đã sửa và retest ca tương ứng. Một lượt full API sau cùng bị timeout30s khi tạo schema đồng thời nhiều build/fixture: 85 qua/535 lỗi, PostgreSQL ghi hủy CREATE INDEX. Đã chạy lại với Command Timeout120 chỉ trong cấu hình test. Một lượt full API trước đó bị PostgreSQL ngắt, 494 qua/124 lỗi, là **FAIL môi trường**, không được báo như full pass hoặc cộng vào kết quả lượt cuối.

Kết quả cuối, runtime hashes và dữ liệu đọc lại: [evidence](evidence/branch-workshop-20261126.json). Không sử dụng số614/482 của tài liệu cũ để báo kết quả mới. `PASS_LIVE_API` chỉ dùng cho đọc lại HTTP trên API5115; `PASS_ISOLATED` là TestServer + PostgreSQL UUID riêng. API5113/provider/pilot cũ không thuộc nghiệm thu này.

## Kiểm tra cuối trên mã hiện tại

- API **621/621**, không skipped, 8,1368 phút (`final621.log`); gồm authorization220 endpoint, POS replace/replay/concurrency, kiểm kê, workshop/gate/retake, PRODUCT trực tiếp, lớp/quiz/practical/certificate, branch launch và các regression hiện hữu.
- Domain **482/482**, không skipped (`domain-final.log`), chạy mới trong lượt này.
- FE **100** kiểm tra adapter (37 integration +36 authoring +27 session), typecheck, lint, E2E TypeScript và production build qua. Adapter không thay thế bằng chứng UI/API.
- Chromium thật: K01, K02 CSV/XLSX/timeout-retry, K03–K06, W01–W04, PRODUCT không INDUCTION, nháp/handoff, bàn phím/lỗi/draft, upgrade pre024 và smoke cuối. Inventory/workshop đã kiểm tra1440/768/390/360. Các case thao tác được chạy theo giai đoạn trên fixture giữ lại, không tuyên bố đã chạy cả file một lần từ đầu.
- W05 thêm UI cảnh báo máy của buổi bị hỏng → hủy buổi → F5 vẫn roster[6], attendance=null, không tính vắng; máy đã xác nhận hoạt động lại. Các tổ hợp âm còn lại có kiểm tra API, chưa bấm từng tổ hợp UI.
- `PASS_LIVE_API`: HTTP đọc lại runtime5115/5114 cùng schema25 và SQL chỉ đọc đúng DB legacy UUID. `FAIL_ENVIRONMENT` và lỗi test setup được ghi riêng trong evidence. Không có blocker môi trường còn tồn tại cho hai luồng demo; sản xuất/API5113 ngoài phạm vi.

## Demo và tiếp tục

Runtime giữ DB `brewforge_test_86379fb320534765acda41174dcf19fc`. Các ID kỹ thuật: nguyên liệu17 (ml), món12 / SOP12; khóa workshop4 / SOP13, enrollment5/6, buổi1/2, buổi bù3, certificate10; người học PRODUCT trực tiếp user16/enrollment10/buổi5–6/certificate11. Tên món là tên fixture trong UI; không gọi nó là một menu Latte sản xuất đã được triển khai.

1. `BRANCH_MANAGER` (`branchmgr`) → `/store-manager/branch-inventory`: xem kho/quầy, lô và khả năng phục vụ. `/store-manager/sales` → Thêm mới để nhập **tổng** ngày/món, hoặc Xem chi tiết → Chỉnh sửa tổng đã có. Không cộng thêm tổng vào bản ghi cũ.
2. Demo mới: chuẩn bị 2.000 ml tại quầy + 1.000 ml trong kho, SOP180 ml/ly và đủ máy/nước. Nhập10, sửa11, rồi tiếp1.000: kết quả lần lượt200/20/1.020. Dataset hiện đã đi tiếp đến workshop/import, nên quầy hiện870 ml; không nhận dataset đã dùng là điểm bắt đầu2.000.
3. `TRAINER` (`trainer`) → khóa PRODUCT nháp → Workshop thực hành: khai danh sách/checklist, chọn chi nhánh và Chuyển quản lý chi nhánh lập lịch. Tác giả hoàn thiện/submit; `RD_MANAGER` duyệt theo quyền hiện có.
4. `BRANCH_MANAGER` → Workshop: lập buổi hoặc lưu nháp, chọn nhiều lượt học. `TRAINING_MANAGER` (`trainingmgr`) chọn trainer. Trainer thiếu chứng chỉ/phạm vi hoặc trùng lịch bị chặn; cho phép dạy khác chi nhánh bằng phạm vi riêng.
5. Trainer nhận/từ chối, điểm danh và checklist. Người vắng dùng buổi bù **cùng requirement**; không sửa buổi vắng thành có mặt để che lịch sử. Sau buổi ghi tổng thực dùng; sửa là thay tổng, không tạo doanh số.
6. `TRAINEE` (`trainee`, `trainee2`) xem Workshop và Khóa học của tôi. Hoàn tất bài/quiz và workshop trước khi trainer đặt/chấm thi. Trang đánh giá dùng video hợp lệ và checklist; chỉ BE cấp certificate khi các gate đạt.

Mật khẩu chỉ lấy từ `BrewForgeApiFactory.SeedPassword` của môi trường Testing hoặc cấu hình test riêng, không chép mật khẩu thật vào tài liệu.

Khởi tạo **DB test mới** từ root:

```powershell
dotnet run --project backend/tools/BranchWorkshopDemo --artifacts-path D:/capstone/BrewForge-task-artifacts/runtime-build
```

Giữ process đó chạy. Nó tạo UUID DB riêng và ghi manifest vào `D:/capstone/BrewForge-task-artifacts`. Tạo hai workshop qua UI trước, rồi đặt file `prepare-workshop.signal` trong thư mục artifacts để harness hoàn thiện/duyệt khóa và chuẩn bị hai enrollment. Chỉ dùng cho fixture Testing. Muốn tiếp tục đúng DB đã giữ, thêm `-- resume`; harness kiểm tra tên UUID, loopback, thư mục storage và schema, rồi chỉ áp dụng migration trên DB đã xác minh đó. Không dùng lệnh này để sửa API5113.

FE riêng, không sửa `.env`:

```powershell
$env:VITE_API_BASE_URL='http://localhost:5115/api/v1'
npm.cmd --prefix frontend run dev -- --host localhost --port 5177 --strictPort
```

Chạy kiểm tra từ thư mục `frontend`, trên fixture riêng còn đúng giai đoạn của case:

```powershell
$env:E2E_BRANCH_WORKSHOP='true'
$env:E2E_BASE_URL='http://localhost:5177'
$env:E2E_API_BASE_URL='http://localhost:5115/api/v1'
npx playwright test e2e/branch-workshop-demo.spec.ts --workers=1
```

Các case ghi dữ liệu có chủ đích; không chạy lại cả file lên dataset đã kết thúc như một flow mới. W03 hỗ trợ đọc lại certificate đã cấp sau khi sửa assertion; K02/K06 giữ tổng cuối khi replay. Để nghiệm thu trọn từ đầu, dùng DB UUID mới, giữ manifest/evidence từng lượt và không xóa dataset đang review.

Trên dataset đã hoàn tất, có thể chạy riêng `--grep 'Final retained'` để đọc lại mà không sửa số kho/điểm danh. Để kiểm tra user16, W03 nhận `E2E_WORKSHOP_PROOF=D:/capstone/BrewForge-task-artifacts/direct-workshop-proof.json` và `E2E_W03_EVIDENCE=D:/capstone/BrewForge-task-artifacts/direct-certificate-ui-evidence.json`.

Fixture nâng cấp pre024 có tool `backend/tools/BranchWorkshopLegacy`; chạy mới sẽ tạo DB UUID, áp001–023 và seed trước khi nâng024/025. `-- resume` chỉ mở lại DB trong manifest đã xác minh và áp schema trên chính DB test đó nếu cần; không reseed. Runtime5114/FE5176 phục vụ kiểm chứng khóa/enrollment/certificate trước thay đổi. Không dùng fixture này làm snapshot sản xuất.
